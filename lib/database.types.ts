
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "categories": {
                  Row: {
                    "created_at": string,"description": string,"id": string,"image_url": string | null,"is_visible": boolean,"name": string,"rule": string,"slug": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string,"id"?: string,"image_url"?: string | null,"is_visible"?: boolean,"name": string,"rule"?: string,"slug": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"id"?: string,"image_url"?: string | null,"is_visible"?: boolean,"name"?: string,"rule"?: string,"slug"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"collections": {
                  Row: {
                    "created_at": string,"description": string,"id": string,"image_url": string | null,"is_demo": boolean,"is_featured": boolean,"is_visible": boolean,"name": string,"slug": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string,"id"?: string,"image_url"?: string | null,"is_demo"?: boolean,"is_featured"?: boolean,"is_visible"?: boolean,"name": string,"slug": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"id"?: string,"image_url"?: string | null,"is_demo"?: boolean,"is_featured"?: boolean,"is_visible"?: boolean,"name"?: string,"slug"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"colors": {
                  Row: {
                    "created_at": string,"hex": string,"id": string,"name": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"hex": string,"id"?: string,"name": string,"sort_order"?: number
                  }
                  Update: {
                    "created_at"?: string,"hex"?: string,"id"?: string,"name"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"coupons": {
                  Row: {
                    "code": string,"created_at": string,"ends_at": string | null,"id": string,"is_active": boolean,"max_uses": number | null,"min_subtotal": number,"starts_at": string | null,"type": string,"updated_at": string,"used_count": number,"value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"ends_at"?: string | null,"id"?: string,"is_active"?: boolean,"max_uses"?: number | null,"min_subtotal"?: number,"starts_at"?: string | null,"type": string,"updated_at"?: string,"used_count"?: number,"value": number
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"ends_at"?: string | null,"id"?: string,"is_active"?: boolean,"max_uses"?: number | null,"min_subtotal"?: number,"starts_at"?: string | null,"type"?: string,"updated_at"?: string,"used_count"?: number,"value"?: number
                  }
                  Relationships: [
                    
                  ]
                },"customer_addresses": {
                  Row: {
                    "address": string,"created_at": string,"id": string,"locality": string,"order_id": string,"postal_code": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string,"created_at"?: string,"id"?: string,"locality"?: string,"order_id": string,"postal_code"?: string,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string,"created_at"?: string,"id"?: string,"locality"?: string,"order_id"?: string,"postal_code"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customer_addresses_order_id_fkey"
      columns: ["order_id"]
isOneToOne: true
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"designs": {
                  Row: {
                    "created_at": string,"description": string,"id": string,"image_url": string | null,"is_demo": boolean,"is_visible": boolean,"name": string,"slug": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string,"id"?: string,"image_url"?: string | null,"is_demo"?: boolean,"is_visible"?: boolean,"name": string,"slug": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"id"?: string,"image_url"?: string | null,"is_demo"?: boolean,"is_visible"?: boolean,"name"?: string,"slug"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"inventory_movements": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": number,"order_id": string | null,"quantity": number,"reason": string,"sku": string,"stock_after": number,"type": string,"variant_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: never,"order_id"?: string | null,"quantity": number,"reason"?: string,"sku": string,"stock_after": number,"type": string,"variant_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: never,"order_id"?: string | null,"quantity"?: number,"reason"?: string,"sku"?: string,"stock_after"?: number,"type"?: string,"variant_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "inventory_movements_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventory_movements_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventory_movements_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"newsletter_subscribers": {
                  Row: {
                    "created_at": string,"email": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"id"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"order_items": {
                  Row: {
                    "color_name": string,"design_name": string,"id": string,"image_url": string | null,"line_total": number | null,"order_id": string,"product_id": string | null,"product_name": string,"quantity": number,"size_name": string,"sku": string,"sort_order": number,"unit_price": number,"variant_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "color_name": string,"design_name"?: string,"id"?: string,"image_url"?: string | null,"line_total"?: never,"order_id": string,"product_id"?: string | null,"product_name": string,"quantity": number,"size_name": string,"sku": string,"sort_order"?: number,"unit_price": number,"variant_id"?: string | null
                  }
                  Update: {
                    "color_name"?: string,"design_name"?: string,"id"?: string,"image_url"?: string | null,"line_total"?: never,"order_id"?: string,"product_id"?: string | null,"product_name"?: string,"quantity"?: number,"size_name"?: string,"sku"?: string,"sort_order"?: number,"unit_price"?: number,"variant_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "catalog_products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"order_status_history": {
                  Row: {
                    "changed_by": string | null,"created_at": string,"event": string,"from_status": string | null,"id": number,"note": string,"order_id": string,"to_status": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_by"?: string | null,"created_at"?: string,"event"?: string,"from_status"?: string | null,"id"?: never,"note"?: string,"order_id": string,"to_status"?: string | null
                  }
                  Update: {
                    "changed_by"?: string | null,"created_at"?: string,"event"?: string,"from_status"?: string | null,"id"?: never,"note"?: string,"order_id"?: string,"to_status"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_status_history_changed_by_fkey"
      columns: ["changed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_status_history_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "admin_notes": string,"cancel_reason": string | null,"cancelled_at": string | null,"cancelled_by": string | null,"code": string,"confirmed_at": string | null,"confirmed_by": string | null,"coupon_code": string | null,"coupon_id": string | null,"created_at": string,"customer_name": string,"customer_notes": string,"customer_phone": string,"delivered_at": string | null,"delivery_method": string,"discount": number,"id": string,"idempotency_key": string,"is_demo": boolean,"paid_amount": number | null,"paid_at": string | null,"payment_method": string,"payment_status": string,"public_token": string,"shipped_at": string | null,"shipping_carrier": string,"shipping_cost": number,"status": string,"stock_deducted": boolean,"subtotal": number,"total": number | null,"tracking_code": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_notes"?: string,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"code": string,"confirmed_at"?: string | null,"confirmed_by"?: string | null,"coupon_code"?: string | null,"coupon_id"?: string | null,"created_at"?: string,"customer_name"?: string,"customer_notes"?: string,"customer_phone"?: string,"delivered_at"?: string | null,"delivery_method"?: string,"discount"?: number,"id"?: string,"idempotency_key": string,"is_demo"?: boolean,"paid_amount"?: number | null,"paid_at"?: string | null,"payment_method"?: string,"payment_status"?: string,"public_token"?: string,"shipped_at"?: string | null,"shipping_carrier"?: string,"shipping_cost"?: number,"status"?: string,"stock_deducted"?: boolean,"subtotal": number,"total"?: never,"tracking_code"?: string,"updated_at"?: string
                  }
                  Update: {
                    "admin_notes"?: string,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"code"?: string,"confirmed_at"?: string | null,"confirmed_by"?: string | null,"coupon_code"?: string | null,"coupon_id"?: string | null,"created_at"?: string,"customer_name"?: string,"customer_notes"?: string,"customer_phone"?: string,"delivered_at"?: string | null,"delivery_method"?: string,"discount"?: number,"id"?: string,"idempotency_key"?: string,"is_demo"?: boolean,"paid_amount"?: number | null,"paid_at"?: string | null,"payment_method"?: string,"payment_status"?: string,"public_token"?: string,"shipped_at"?: string | null,"shipping_carrier"?: string,"shipping_cost"?: number,"status"?: string,"stock_deducted"?: boolean,"subtotal"?: number,"total"?: never,"tracking_code"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_cancelled_by_fkey"
      columns: ["cancelled_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_confirmed_by_fkey"
      columns: ["confirmed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_coupon_id_fkey"
      columns: ["coupon_id"]
isOneToOne: false
      referencedRelation: "coupons"
      referencedColumns: ["id"]
    }
                  ]
                },"pages": {
                  Row: {
                    "content": string,"is_published": boolean,"seo_description": string,"slug": string,"sort_order": number,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content"?: string,"is_published"?: boolean,"seo_description"?: string,"slug": string,"sort_order"?: number,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "content"?: string,"is_published"?: boolean,"seo_description"?: string,"slug"?: string,"sort_order"?: number,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"product_collections": {
                  Row: {
                    "collection_id": string,"product_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "collection_id": string,"product_id": string
                  }
                  Update: {
                    "collection_id"?: string,"product_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_collections_collection_id_fkey"
      columns: ["collection_id"]
isOneToOne: false
      referencedRelation: "collections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_collections_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "catalog_products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_collections_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"product_images": {
                  Row: {
                    "alt": string,"color_id": string | null,"created_at": string,"id": string,"product_id": string,"sort_order": number,"storage_path": string | null,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alt"?: string,"color_id"?: string | null,"created_at"?: string,"id"?: string,"product_id": string,"sort_order"?: number,"storage_path"?: string | null,"url": string
                  }
                  Update: {
                    "alt"?: string,"color_id"?: string | null,"created_at"?: string,"id"?: string,"product_id"?: string,"sort_order"?: number,"storage_path"?: string | null,"url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_images_color_id_fkey"
      columns: ["color_id"]
isOneToOne: false
      referencedRelation: "colors"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_images_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "catalog_products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_images_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"product_tags": {
                  Row: {
                    "product_id": string,"tag_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "product_id": string,"tag_id": string
                  }
                  Update: {
                    "product_id"?: string,"tag_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_tags_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "catalog_products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_tags_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_tags_tag_id_fkey"
      columns: ["tag_id"]
isOneToOne: false
      referencedRelation: "tags"
      referencedColumns: ["id"]
    }
                  ]
                },"product_variants": {
                  Row: {
                    "color_id": string,"created_at": string,"id": string,"is_active": boolean,"product_id": string,"size_id": string,"sku": string,"stock": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "color_id": string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"product_id": string,"size_id": string,"sku": string,"stock"?: number,"updated_at"?: string
                  }
                  Update: {
                    "color_id"?: string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"product_id"?: string,"size_id"?: string,"sku"?: string,"stock"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_variants_color_id_fkey"
      columns: ["color_id"]
isOneToOne: false
      referencedRelation: "colors"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_variants_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "catalog_products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_variants_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_variants_size_id_fkey"
      columns: ["size_id"]
isOneToOne: false
      referencedRelation: "sizes"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "care_instructions": string,"category_id": string | null,"composition": string,"created_at": string,"description": string,"design_id": string | null,"id": string,"is_demo": boolean,"is_featured": boolean,"is_new": boolean,"is_upcoming": boolean,"low_stock_threshold": number,"name": string,"price": number,"published_at": string | null,"sale_ends_at": string | null,"sale_price": number | null,"sale_starts_at": string | null,"search_text": string,"seo_description": string,"seo_title": string,"size_chart_id": string | null,"slug": string,"sold_count": number,"status": string,"updated_at": string,"effective_price": number | null
                  }
                  ComputedFields: "effective_price"
                  Insert: {
                    "care_instructions"?: string,"category_id"?: string | null,"composition"?: string,"created_at"?: string,"description"?: string,"design_id"?: string | null,"id"?: string,"is_demo"?: boolean,"is_featured"?: boolean,"is_new"?: boolean,"is_upcoming"?: boolean,"low_stock_threshold"?: number,"name": string,"price": number,"published_at"?: string | null,"sale_ends_at"?: string | null,"sale_price"?: number | null,"sale_starts_at"?: string | null,"search_text"?: string,"seo_description"?: string,"seo_title"?: string,"size_chart_id"?: string | null,"slug": string,"sold_count"?: number,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "care_instructions"?: string,"category_id"?: string | null,"composition"?: string,"created_at"?: string,"description"?: string,"design_id"?: string | null,"id"?: string,"is_demo"?: boolean,"is_featured"?: boolean,"is_new"?: boolean,"is_upcoming"?: boolean,"low_stock_threshold"?: number,"name"?: string,"price"?: number,"published_at"?: string | null,"sale_ends_at"?: string | null,"sale_price"?: number | null,"sale_starts_at"?: string | null,"search_text"?: string,"seo_description"?: string,"seo_title"?: string,"size_chart_id"?: string | null,"slug"?: string,"sold_count"?: number,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_design_id_fkey"
      columns: ["design_id"]
isOneToOne: false
      referencedRelation: "designs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_size_chart_id_fkey"
      columns: ["size_chart_id"]
isOneToOne: false
      referencedRelation: "size_charts"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"email": string | null,"full_name": string,"id": string,"is_active": boolean,"role": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email"?: string | null,"full_name"?: string,"id": string,"is_active"?: boolean,"role"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string | null,"full_name"?: string,"id"?: string,"is_active"?: boolean,"role"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_role_fkey"
      columns: ["role"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["id"]
    }
                  ]
                },"roles": {
                  Row: {
                    "description": string,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "description"?: string,"id": string,"name": string
                  }
                  Update: {
                    "description"?: string,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"size_charts": {
                  Row: {
                    "created_at": string,"garment_type": string,"id": string,"is_example": boolean,"is_visible": boolean,"measurements": (string)[],"name": string,"notes": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"garment_type"?: string,"id"?: string,"is_example"?: boolean,"is_visible"?: boolean,"measurements"?: (string)[],"name": string,"notes"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"garment_type"?: string,"id"?: string,"is_example"?: boolean,"is_visible"?: boolean,"measurements"?: (string)[],"name"?: string,"notes"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"size_measurements": {
                  Row: {
                    "id": string,"measurement": string,"size_chart_id": string,"size_id": string,"value_cm": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"measurement": string,"size_chart_id": string,"size_id": string,"value_cm": number
                  }
                  Update: {
                    "id"?: string,"measurement"?: string,"size_chart_id"?: string,"size_id"?: string,"value_cm"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "size_measurements_size_chart_id_fkey"
      columns: ["size_chart_id"]
isOneToOne: false
      referencedRelation: "size_charts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "size_measurements_size_id_fkey"
      columns: ["size_id"]
isOneToOne: false
      referencedRelation: "sizes"
      referencedColumns: ["id"]
    }
                  ]
                },"sizes": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"sort_order"?: number
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"store_settings": {
                  Row: {
                    "announcement_text": string,"benefits": NonNullable<Json>,"brand_name": string,"business_hours": string,"color_accent": string,"color_ink": string,"color_paper": string,"contact_address": string,"contact_email": string,"delivery_methods": (string)[],"facebook_url": string,"favicon_url": string | null,"hero_cta_href": string,"hero_cta_label": string,"hero_image_url": string | null,"hero_subtitle": string,"hero_title": string,"id": number,"instagram_url": string,"legal_name": string,"logo_url": string | null,"newsletter_enabled": boolean,"order_closing": string,"order_greeting": string,"seo_description": string,"seo_title": string,"shipping_summary": string,"show_demo_products": boolean,"show_net_price": boolean,"tagline": string,"tax_id": string,"tiktok_url": string,"updated_at": string,"vat_rate": number,"whatsapp_float_message": string,"whatsapp_number": string,"youtube_url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "announcement_text"?: string,"benefits"?: NonNullable<Json>,"brand_name"?: string,"business_hours"?: string,"color_accent"?: string,"color_ink"?: string,"color_paper"?: string,"contact_address"?: string,"contact_email"?: string,"delivery_methods"?: (string)[],"facebook_url"?: string,"favicon_url"?: string | null,"hero_cta_href"?: string,"hero_cta_label"?: string,"hero_image_url"?: string | null,"hero_subtitle"?: string,"hero_title"?: string,"id"?: number,"instagram_url"?: string,"legal_name"?: string,"logo_url"?: string | null,"newsletter_enabled"?: boolean,"order_closing"?: string,"order_greeting"?: string,"seo_description"?: string,"seo_title"?: string,"shipping_summary"?: string,"show_demo_products"?: boolean,"show_net_price"?: boolean,"tagline"?: string,"tax_id"?: string,"tiktok_url"?: string,"updated_at"?: string,"vat_rate"?: number,"whatsapp_float_message"?: string,"whatsapp_number"?: string,"youtube_url"?: string
                  }
                  Update: {
                    "announcement_text"?: string,"benefits"?: NonNullable<Json>,"brand_name"?: string,"business_hours"?: string,"color_accent"?: string,"color_ink"?: string,"color_paper"?: string,"contact_address"?: string,"contact_email"?: string,"delivery_methods"?: (string)[],"facebook_url"?: string,"favicon_url"?: string | null,"hero_cta_href"?: string,"hero_cta_label"?: string,"hero_image_url"?: string | null,"hero_subtitle"?: string,"hero_title"?: string,"id"?: number,"instagram_url"?: string,"legal_name"?: string,"logo_url"?: string | null,"newsletter_enabled"?: boolean,"order_closing"?: string,"order_greeting"?: string,"seo_description"?: string,"seo_title"?: string,"shipping_summary"?: string,"show_demo_products"?: boolean,"show_net_price"?: boolean,"tagline"?: string,"tax_id"?: string,"tiktok_url"?: string,"updated_at"?: string,"vat_rate"?: number,"whatsapp_float_message"?: string,"whatsapp_number"?: string,"youtube_url"?: string
                  }
                  Relationships: [
                    
                  ]
                },"tags": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"slug": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"withdrawal_requests": {
                  Row: {
                    "code": string,"contact": string,"created_at": string,"full_name": string,"id": string,"is_resolved": boolean,"message": string,"order_code": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"contact": string,"created_at"?: string,"full_name": string,"id"?: string,"is_resolved"?: boolean,"message"?: string,"order_code"?: string
                  }
                  Update: {
                    "code"?: string,"contact"?: string,"created_at"?: string,"full_name"?: string,"id"?: string,"is_resolved"?: boolean,"message"?: string,"order_code"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "catalog_products": {
                  Row: {
                    "category_id": string | null,"collection_ids": (string)[],"color_ids": (string)[],"colors": NonNullable<Json>,"description": string,"design_id": string | null,"id": string,"images": NonNullable<Json>,"in_stock": boolean | null,"is_demo": boolean,"is_featured": boolean,"is_new": boolean,"is_upcoming": boolean,"list_price": number,"name": string,"on_sale": boolean | null,"price": number | null,"published_at": string | null,"search_text": string,"size_ids": (string)[],"slug": string,"sold_count": number,"tag_ids": (string)[],"total_stock": number,"updated_at": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "products_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_design_id_fkey"
      columns: ["design_id"]
isOneToOne: false
      referencedRelation: "designs"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "adjust_stock":
{ Args: { "p_mode": string,"p_quantity": number,"p_reason": string,"p_variant_id": string }; Returns: number
                           },
"adjust_stock_many":
{ Args: { "p_entries": Json,"p_mode": string,"p_reason": string }; Returns: undefined
                           },
"admin_dashboard":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"advance_order":
{ Args: { "p_note"?: string,"p_order_id": string,"p_status": string }; Returns: undefined
                           },
"allow_login":
{ Args: { "p_client": string }; Returns: boolean
                           },
"cancel_order":
{ Args: { "p_order_id": string,"p_reason": string,"p_restore_stock"?: boolean }; Returns: undefined
                           },
"confirm_order":
{ Args: { "p_note"?: string,"p_order_id": string }; Returns: undefined
                           },
"create_order":
{ Args: { "p_client": string,"p_coupon": string,"p_customer": Json,"p_expected_total"?: number,"p_idempotency_key": string,"p_items": Json }; Returns: Json
                           },
"delete_demo_data":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"duplicate_product":
{ Args: { "p_product_id": string }; Returns: string
                           },
"effective_price":
{ Args: { "p": Omit<Database["public"]['Tables']["products"]['Row'], Database["public"]['Tables']["products"]['ComputedFields']> }; Returns: number
                           },
"get_order_by_token":
{ Args: { "p_token": string }; Returns: Json
                           },
"quote_cart":
{ Args: { "p_client"?: string,"p_coupon"?: string,"p_items": Json }; Returns: Json
                           },
"register_payment":
{ Args: { "p_amount": number,"p_method": string,"p_order_id": string,"p_paid": boolean,"p_paid_at"?: string }; Returns: undefined
                           },
"request_withdrawal":
{ Args: { "p_client": string,"p_contact": string,"p_message": string,"p_name": string,"p_order_code": string }; Returns: Json
                           },
"set_product_relations":
{ Args: { "p_collection_ids": (string)[],"p_product_id": string,"p_tag_ids": (string)[] }; Returns: undefined
                           },
"set_staff_member":
{ Args: { "p_full_name": string,"p_is_active": boolean,"p_role": string,"p_user_id": string }; Returns: undefined
                           },
"subscribe_newsletter":
{ Args: { "p_client": string,"p_email": string }; Returns: string
                           },
"update_order_details":
{ Args: { "p": Json,"p_order_id": string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
