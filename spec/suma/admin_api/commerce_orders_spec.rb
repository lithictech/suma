# frozen_string_literal: true

require "suma/admin_api/commerce_orders"
require "suma/api/behaviors"

RSpec.describe Suma::AdminAPI::CommerceOrders, :db do
  include Rack::Test::Methods

  let(:app) { described_class.build_app }
  let(:admin) { Suma::Fixtures.member.admin.create }

  before(:each) do
    login_as(admin)
  end

  it_behaves_like "an endpoint with subroutes for related resources" do
    let(:detail_route) do
      "/v1/commerce_orders/#{Suma::Fixtures.order.create.id}"
    end
  end

  describe "GET /v1/commerce_orders" do
    it "returns all orders" do
      objs = Array.new(2) { Suma::Fixtures.order.create }

      get "/v1/commerce_orders"

      expect(last_response).to have_status(200)
      expect(last_response).to have_json_body.
        that_includes(items: have_same_ids_as(*objs))
    end

    it_behaves_like "an endpoint with pagination" do
      let(:url) { "/v1/commerce_orders" }
      def make_item(i)
        # Sorting is newest first, so the first items we create need to the the oldest.
        created = Time.now - i.days
        return Suma::Fixtures.order.create(created_at: created)
      end
    end

    it_behaves_like "an endpoint with member-supplied ordering" do
      let(:url) { "/v1/commerce_orders" }
      let(:order_by_field) { "id" }
      def make_item(_i)
        return Suma::Fixtures.order.create(
          created_at: Time.now + rand(1..100).days,
        )
      end
    end

    it_behaves_like "an endpoint capable of search" do
      let(:url) { "/v1/commerce_orders" }
      let(:search_term) { "zzz" }

      def make_matching_items
        return [
          Suma::Fixtures.order.as_purchased_by(name: "zzz").create,
        ]
      end

      def make_non_matching_items
        return [
          Suma::Fixtures.order.as_purchased_by(name: "wibble").create,
        ]
      end
    end
  end

  describe "GET /v1/commerce_orders/:id" do
    it "returns the order" do
      o = Suma::Fixtures.order.as_purchased_by(admin).create

      get "/v1/commerce_orders/#{o.id}"

      expect(last_response).to have_status(200)
      expect(last_response).to have_json_body.that_includes(
        id: o.id,
        checkout: include(items: include(
          url: "/v1/commerce_orders/#{o.id}/items",
          items: have_length(1),
        )),
      )
    end

    it "403s if the item does not exist" do
      get "/v1/commerce_orders/0"

      expect(last_response).to have_status(403)
    end
  end

  describe "POST /v1/commerce_orders/:id/state_machines/:machine/:event" do
    it "processes the state" do
      o = Suma::Fixtures.order.as_purchased_by(admin).create
      expect(o).to have_attributes(order_status: "open")

      post "/v1/commerce_orders/#{o.id}/state_machines/order_status/complete"

      expect(last_response).to have_status(200)
      expect(last_response).to have_json_body.that_includes(id: o.id, order_status: "completed")
    end
  end

  describe "POST /v1/commerce_orders/:id/fulfillment_option" do
    it "changes the order's fulfillment option" do
      o = Suma::Fixtures.order.as_purchased_by(admin).create
      newopt = Suma::Fixtures.offering_fulfillment_option(offering: o.checkout.cart.offering).create

      post "/v1/commerce_orders/#{o.id}/fulfillment_option", fulfillment_option_id: newopt.id

      expect(last_response).to have_status(200)
      expect(last_response).to have_json_body.
        that_includes(checkout: include(fulfillment_option: include(id: newopt.id)))
      expect(o.refresh.checkout.refresh.fulfillment_option).to be === newopt
    end

    it "is not gated by order or fulfillment status" do
      o = Suma::Fixtures.order.as_purchased_by(admin).claimed.create
      newopt = Suma::Fixtures.offering_fulfillment_option(offering: o.checkout.cart.offering).create

      post "/v1/commerce_orders/#{o.id}/fulfillment_option", fulfillment_option_id: newopt.id

      expect(last_response).to have_status(200)
      expect(o.refresh.checkout.refresh.fulfillment_option).to be === newopt
    end

    it "400s for a fulfillment option belonging to another offering" do
      o = Suma::Fixtures.order.as_purchased_by(admin).create
      otheropt = Suma::Fixtures.offering_fulfillment_option.create

      post "/v1/commerce_orders/#{o.id}/fulfillment_option", fulfillment_option_id: otheropt.id

      expect(last_response).to have_status(400)
    end
  end
end
