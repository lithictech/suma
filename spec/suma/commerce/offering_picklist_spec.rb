# frozen_string_literal: true

RSpec.describe Suma::Commerce::OfferingPicklist, :db do
  describe "build" do
    it "collects order items for uncanceled orders in the offering" do
      offering = Suma::Fixtures.offering.create
      cart = Suma::Fixtures.cart(offering:).with_any_product.create
      checkout = Suma::Fixtures.checkout(cart:).populate_items.completed.create
      order = Suma::Fixtures.order(checkout:).create

      picklist = described_class.new(offering).build

      expect(picklist.order_items).to contain_exactly(have_attributes(serial: order.serial))
    end
  end

  describe described_class::Exporter do
    it "exports order items to csv with the same columns as the admin UI", lang: :en do
      member = Suma::Fixtures.member.create(name: "Jane Doe", phone: "12223334444")
      offering = Suma::Fixtures.offering.create
      fulfillment_option = Suma::Fixtures.offering_fulfillment_option(offering:).
        create(description: translated_text("Front Porch"))
      cart = Suma::Fixtures.cart(offering:, member:).with_any_product.create
      checkout = Suma::Fixtures.checkout(cart:).with_fulfillment_option(fulfillment_option).
        populate_items.completed.create
      order = Suma::Fixtures.order(checkout:).create
      product = cart.items.first.product

      picklist = Suma::Commerce::OfferingPicklist.new(offering).build

      csv = described_class.new(picklist.order_items).to_csv
      lines = <<~LINES
        Serial,Member,Phone,PhoneLast4,Qty,Product,Fulfillment,Status
        #{order.serial},Jane Doe,(222) 333-4444,4444,1,#{product.name.en},Front Porch,unfulfilled
      LINES
      expect(csv).to eq(lines)
    end

    it "uses a dash for items with no fulfillment option", lang: :en do
      offering = Suma::Fixtures.offering.create
      cart = Suma::Fixtures.cart(offering:).with_any_product.create
      checkout = Suma::Fixtures.checkout(cart:).populate_items.completed.create
      checkout.update(fulfillment_option: nil)
      Suma::Fixtures.order(checkout:).create

      picklist = Suma::Commerce::OfferingPicklist.new(offering).build

      csv = described_class.new(picklist.order_items).to_csv
      expect(csv).to include(",-,unfulfilled\n")
    end
  end
end
