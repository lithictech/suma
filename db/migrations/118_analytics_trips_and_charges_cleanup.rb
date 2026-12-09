# frozen_string_literal: true

Sequel.migration do
  up do
    alter_table(Sequel[:analytics][:trips]) do
      # Added in 093_analytics_oct2025 but never set by the denormalizer.
      drop_column :total
      # Removed from the denormalizer in 2064fddc, but the column itself was left behind.
      drop_column :our_cost
    end

    alter_table(Sequel[:analytics][:charges]) do
      add_column :paid_off_platform, :decimal
    end

    run <<~SQL
      UPDATE analytics.charges ac
      SET paid_off_platform = c.off_platform_amount_cents / 100.0
      FROM charges c
      WHERE c.id = ac.charge_id
    SQL
  end

  down do
    alter_table(Sequel[:analytics][:trips]) do
      add_column :total, :decimal
      add_column :our_cost, :decimal
    end

    alter_table(Sequel[:analytics][:charges]) do
      drop_column :paid_off_platform
    end
  end
end
