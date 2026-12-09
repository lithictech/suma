# frozen_string_literal: true

require "amigo/job"

class Suma::Async::AnalyticsDispatch
  extend Amigo::Job

  on "suma.*"

  def _perform(event)
    prefix, _sep, action = event.name.rpartition(".")
    return unless ["created", "updated", "destroyed"].include?(action)
    model_class = Suma::Postgres::Model.descendants.find { |d| d.event_prefix == prefix }
    raise Suma::InvalidPrecondition, "cannot find model for #{prefix}" if model_class.nil?

    if action == "destroyed"
      Suma::Analytics.destroy_from_transactional_model(model_class, event.payload[0])
      return
    end

    begin
      oltp_model = self.lookup_model(model_class, event)
    rescue RuntimeError => e
      raise e unless e.to_s.end_with?("does not exist")
      raise e unless Suma::Analytics::Model.ignore_missing?(model_class)
      self.logger.info("model_lookup_failed", model_class: model_class.to_s)
      return
    end
    Suma::Analytics.upsert_from_transactional_model(oltp_model)
  end
end
