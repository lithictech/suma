# frozen_string_literal: true

require "appydays/configurable"

module Suma::Analytics
  include Appydays::Configurable

  configurable(:analytics) do
    setting :fiscal_year_start_month, 7
    setting :reporting_timezone, "America/Los_Angeles"
  end

  class << self
    def olap_classes = Suma::Analytics::Model.descendants.reject(&:anonymous?)

    # Given an OLTP model instances (like a Suma::Member),
    # upsert them into all corresponding analytics tables.
    # All instances in +oltp_models+ must have the same type.
    def upsert_from_transactional_model(oltp_models, olap_classes: nil)
      oltp_models = Suma.as_ary(oltp_models)
      return nil if oltp_models.empty?
      uniq_oltp_classes = oltp_models.map(&:class).uniq
      raise Suma::InvalidPrecondition, "models must all be the same type, got: #{uniq_oltp_classes.map(&:name)}" unless
        uniq_oltp_classes.one?
      model_cls = oltp_models.first.class.first.class
      eligible_olap_classes = self.olap_classes.select { |d| d.denormalize_from?(model_cls) }
      olap_classes = olap_classes.nil? ? eligible_olap_classes : (olap_classes & eligible_olap_classes)
      return nil if olap_classes.empty?
      row_groups = SequelTranslatedText.language(SequelTranslatedText.default_language) do
        olap_classes.map do |olap_cls|
          oltp_models.flat_map { |o| olap_cls.to_rows(o) }
        end
      end
      upserting = olap_classes.zip(row_groups)
      upserting.each { |(m, rows)| m.upsert_rows(*rows) }
      return upserting
    end

    # Destroy analytics rows that are based on the given model class and ids.
    # For example, [Suma::Member, 1] would destroy Suma::Analytics::Member rows with a member_id of 1.
    def destroy_from_transactional_model(oltp_class, ids)
      olap_classes = self.olap_classes.select { |d| d.destroy_from?(oltp_class) }
      olap_classes.each { |m| m.destroy_rows(ids) }
    end

    # Upsert all data from all transactional classes that are denormalized.
    # Importing is designed to be as efficient as possible, but is still pretty slow.
    # Usually you'd use this after a +truncate_all+, or adding new columns to an analytics table.
    #
    # @param oltp_classes [Array<Class>,Class] Reimport analytics models depend on any of these classes.
    #   All rows are imported. If nil, use all oltp classes that olap classes depend on.
    #   For example, using +oltp_classes+ of +Suma::Order
    #   will process +Suma::Analytics::Member+ and +Suma::Analytics::Order+.
    # @param olap_classes [Array<Class>,Class] Reimport these analytics models only.
    #   All oltp classe that these olap models depend on will be loaded and imported.
    #   For example, using +olap_classes+ of +Suma::Analytics::Member+ will process all members and orders.
    def reimport_all(oltp_classes: nil, olap_classes: nil)
      olap_classes ||= self.olap_classes
      olap_classes = Suma.as_ary(olap_classes)
      oltp_classes ||= olap_classes.flat_map(&:denormalizing_from).uniq
      oltp_classes = Suma.as_ary(oltp_classes)
      oltp_classes.each do |oltp_cls|
        oltp_cls.dataset.each_cursor_page(yield_page: true) do |rows|
          self.upsert_from_transactional_model(rows, olap_classes:)
        end
      end
    end

    def truncate_all
      self.olap_classes.each { |m| m.truncate(cascade: true) }
    end
  end

  module DateDeconstruction
    module_function def reporting_timezone = Suma::Analytics.reporting_timezone
    module_function def fiscal_year_start_month = Suma::Analytics.fiscal_year_start_month

    # Return an array of tuples of column denormalizers.
    # @param ts_col [Symbol] Timestamp column.
    # @return [Array]
    module_function def denormalizers(ts_col)
      return [
        [:calendar_year, ->(m) { self.calendar_year(m.send(ts_col)) }],
        [:calendar_month, ->(m) { self.calendar_month(m.send(ts_col)) }],
        [:fiscal_year, ->(m) { self.fiscal_year(m.send(ts_col)) }],
        [:fiscal_month, ->(m) { self.fiscal_month(m.send(ts_col)) }],
      ]
    end

    # Return a dictionary of column keys/values for the timestamp.
    # @param v [Time]
    # @return [Hash]
    module_function def values(v)
      return {
        calendar_year: self.calendar_year(v),
        calendar_month: self.calendar_month(v),
        fiscal_year: self.fiscal_year(v),
        fiscal_month: self.fiscal_month(v),
      }
    end

    # @return [Integer,nil]
    module_function def calendar_year(time) = time&.in_time_zone(self.reporting_timezone)&.year

    # @return [Integer,nil]
    module_function def calendar_month(time) = time&.in_time_zone(self.reporting_timezone)&.month

    # @return [Integer,nil] Named for the calendar year the fiscal year ends in,
    #   eg a fiscal year starting July 2026 and ending June 2027 is fiscal year 2027.
    module_function def fiscal_year(time)
      t = time&.in_time_zone(self.reporting_timezone)
      return nil if t.nil?
      t.month >= self.fiscal_year_start_month ? t.year + 1 : t.year
    end

    # @return [Integer,nil] 1-indexed, where 1 is the first month of the fiscal year
    module_function def fiscal_month(time)
      t = time&.in_time_zone(self.reporting_timezone)
      return nil if t.nil?
      ((t.month - self.fiscal_year_start_month + 12) % 12) + 1
    end
  end
end
