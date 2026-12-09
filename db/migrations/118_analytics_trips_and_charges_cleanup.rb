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

    alter_table(Sequel[:analytics][:funding_transactions]) do
      add_column :stripe_charge_id, :text
      add_column :increase_ach_transfer_id, :text
      add_column :off_platform_check_or_transaction_number, :text
    end

    alter_table(Sequel[:analytics][:payout_transactions]) do
      add_column :stripe_refund_id, :text
      add_column :off_platform_check_or_transaction_number, :text
    end
  end

  down do
    alter_table(Sequel[:analytics][:trips]) do
      add_column :total, :decimal
      add_column :our_cost, :decimal
    end

    alter_table(Sequel[:analytics][:charges]) do
      drop_column :paid_off_platform
    end

    alter_table(Sequel[:analytics][:funding_transactions]) do
      drop_column :stripe_charge_id
      drop_column :increase_ach_transfer_id
      drop_column :off_platform_check_or_transaction_number
    end

    alter_table(Sequel[:analytics][:payout_transactions]) do
      drop_column :stripe_refund_id
      drop_column :off_platform_check_or_transaction_number
    end
  end
end
