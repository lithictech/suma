# frozen_string_literal: true

Sequel.migration do
  tables = [
    :charges,
    :orders,
    :order_items,
    :trips,
    :members,
    :book_transactions,
    :funding_transactions,
    :payout_transactions,
  ]
  up do
    tables.each do |table|
      alter_table(Sequel[:analytics][table]) do
        add_column :calendar_year, :integer
        add_column :calendar_month, :integer
        add_column :fiscal_year, :integer
        add_column :fiscal_month, :integer
      end
    end
  end

  down do
    tables.each do |table|
      alter_table(Sequel[:analytics][table]) do
        drop_column :calendar_year
        drop_column :calendar_month
        drop_column :fiscal_year
        drop_column :fiscal_month
      end
    end
  end
end
