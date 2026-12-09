# frozen_string_literal: true

Sequel.migration do
  up do
    alter_table(Sequel[:analytics][:funding_transactions]) do
      add_column :funds_cleared_at, :timestamptz
    end

    alter_table(Sequel[:analytics][:payout_transactions]) do
      add_column :funds_settled_at, :timestamptz
    end
  end

  down do
    alter_table(Sequel[:analytics][:funding_transactions]) do
      drop_column :funds_cleared_at
    end

    alter_table(Sequel[:analytics][:payout_transactions]) do
      drop_column :funds_settled_at
    end
  end
end
