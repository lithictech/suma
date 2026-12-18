# frozen_string_literal: true

require "grape"
require "suma/admin_api"

class Suma::AdminAPI::CommerceOrders < Suma::AdminAPI::V1
  include Suma::AdminAPI::Entities

  class ListOrderEntity < OrderEntity
    expose :total_item_count
  end

  class CheckoutItemEntity < BaseModelEntity
    include Suma::AdminAPI::Entities

    model Suma::Commerce::CheckoutItem
    expose :id
    expose :offering_product, with: OfferingProductEntity
    expose :quantity
    expose :checkout_id
  end

  class CheckoutEntity < BaseModelEntity
    include Suma::AdminAPI::Entities
    include AutoExposeBase

    model Suma::Commerce::Checkout
    expose :undiscounted_cost, with: MoneyEntity
    expose :customer_cost, with: MoneyEntity
    expose :savings, with: MoneyEntity
    expose :handling, with: MoneyEntity
    expose :tax, with: MoneyEntity
    expose :total, with: MoneyEntity
    expose :payment_instrument, with: PaymentInstrumentEntity
    expose :fulfillment_option, with: OfferingFulfillmentOptionEntity
    expose_related :items, with: CheckoutItemEntity, all: true, inherit_permissions: true
  end

  class OrderAuditLogEntity < AuditLogEntity
    model Suma::Commerce::OrderAuditLog
  end

  class DetailedCommerceOrderEntity < OrderEntity
    include Suma::AdminAPI::Entities
    include AutoExposeDetail

    expose :serial
    expose :charge, with: ChargeWithPricesEntity
    expose_related :audit_logs, with: OrderAuditLogEntity, inherit_permissions: true
    expose :offering, with: OfferingEntity, &self.delegate_to(:checkout, :cart, :offering)
    expose :checkout, with: CheckoutEntity
    expose :order_status_machine, with: StateMachineEntity
    expose :fulfillment_status_machine, with: StateMachineEntity
    expose :fulfillment_options_for_unrestricted_editing,
           as: :available_fulfillment_options,
           with: OfferingFulfillmentOptionEntity
  end

  resource :commerce_orders do
    Suma::AdminAPI::CommonEndpoints.list(
      self,
      Suma::Commerce::Order,
      ListOrderEntity,
    )
    Suma::AdminAPI::CommonEndpoints.get_one(
      self,
      Suma::Commerce::Order,
      DetailedCommerceOrderEntity,
    )
    route_param :id, type: Integer do
      Suma::AdminAPI::CommonEndpoints.related(
        self,
        Suma::Commerce::Order,
        Suma::Commerce::CheckoutItem,
        CheckoutItemEntity,
        :checkout_items,
        inherit_permissions: true,
        route_name: :items,
        dataset_method: :checkout_items_dataset,
      )

      params do
        requires :fulfillment_option_id, type: Integer
      end
      post :fulfillment_option do
        check_admin_role_access!(:write, Suma::Commerce::Order)
        (order = Suma::Commerce::Order[params[:id]]) or forbidden!
        option = order.fulfillment_options_for_unrestricted_editing.find do |o|
          o.id == params[:fulfillment_option_id]
        end
        invalid!("Not a valid fulfillment option") unless option
        order.checkout.update(fulfillment_option: option)
        admin_action_handler :update
        status 200
        present order, with: DetailedCommerceOrderEntity
      end
    end
    Suma::AdminAPI::CommonEndpoints.process_state_machine(
      self,
      Suma::Commerce::Order,
      DetailedCommerceOrderEntity,
      :order_status,
    )
    Suma::AdminAPI::CommonEndpoints.process_state_machine(
      self,
      Suma::Commerce::Order,
      DetailedCommerceOrderEntity,
      :fulfillment_status,
    )
  end
end
