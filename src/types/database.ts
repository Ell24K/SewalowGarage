export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          phone: string
          display_name: string
          role: 'owner' | 'admin'
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          phone: string
          display_name: string
          role?: 'owner' | 'admin'
          is_active?: boolean
        }
        Update: {
          phone?: string
          display_name?: string
          role?: 'owner' | 'admin'
          is_active?: boolean
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          id: number
          business_name: string
          tagline: string
          hero_headline: string
          hero_subheadline: string
          about_short: string
          about_long: string
          owner_whatsapp: string
          admin_whatsapp: string
          owner_name: string
          admin_name: string
          discord_url: string
          whatsapp_channel_url: string
          shop_open: boolean
          order_expiry_minutes: number
          payment_instructions: string
          terms_text: string
          privacy_text: string
          updated_at: string
        }
        Insert: Partial<Database['public']['Tables']['site_settings']['Row']>
        Update: Partial<Database['public']['Tables']['site_settings']['Row']>
        Relationships: []
      }
      products: {
        Row: {
          id: string
          sku: string
          slug: string
          name: string
          category: 'samp_skins' | 'tools' | 'other'
          price: number
          description: string
          specs: Json
          compatibility: string
          thumbnail_path: string | null
          images: string[]
          total_slots: number
          low_stock_threshold: number
          is_best_seller: boolean
          is_featured: boolean
          is_published: boolean
          sort_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          sku: string
          slug: string
          name: string
          category: 'samp_skins' | 'tools' | 'other'
          price: number
          description?: string
          specs?: Json
          compatibility?: string
          thumbnail_path?: string | null
          images?: string[]
          total_slots?: number
          low_stock_threshold?: number
          is_best_seller?: boolean
          is_featured?: boolean
          is_published?: boolean
          sort_order?: number
        }
        Update: Partial<Database['public']['Tables']['products']['Insert']>
        Relationships: []
      }
      product_slots: {
        Row: {
          id: string
          product_id: string
          slot_number: number
          state: 'available' | 'reserved' | 'sold'
          order_id: string | null
          sold_at: string | null
          created_at: string
        }
        Insert: {
          product_id: string
          slot_number: number
          state?: 'available' | 'reserved' | 'sold'
          order_id?: string | null
          sold_at?: string | null
        }
        Update: Partial<Database['public']['Tables']['product_slots']['Insert']>
        Relationships: []
      }
      orders: {
        Row: {
          id: string
          order_code: string
          user_id: string | null
          product_id: string
          product_name: string
          product_sku: string
          quantity: number
          unit_price: number
          total_price: number
          buyer_name: string
          buyer_whatsapp: string
          buyer_note: string | null
          status: 'pending' | 'payment_review' | 'paid' | 'delivered' | 'cancelled' | 'expired'
          payment_proof_path: string | null
          payment_reference: string | null
          payment_submitted_at: string | null
          assigned_admin_id: string | null
          route_target: 'owner' | 'admin' | null
          admin_note: string | null
          expires_at: string
          paid_at: string | null
          delivered_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: Record<string, unknown>
        Update: Record<string, unknown>
        Relationships: []
      }
      component_catalog: {
        Row: {
          id: string
          code: string
          label: string
          description: string
          kind: 'from_zero' | 'modify'
          price: number
          is_active: boolean
          sort_order: number
          created_at: string
        }
        Insert: {
          code: string
          label: string
          description?: string
          kind: 'from_zero' | 'modify'
          price?: number
          is_active?: boolean
          sort_order?: number
        }
        Update: Partial<Database['public']['Tables']['component_catalog']['Insert']>
        Relationships: []
      }
      custom_requests: {
        Row: {
          id: string
          request_code: string
          ref_token: string
          user_id: string | null
          kind: 'from_zero' | 'modify'
          base_product_id: string | null
          base_product_name: string | null
          title: string
          description: string
          reference_files: string[]
          status:
            | 'submitted'
            | 'reviewing'
            | 'quoted'
            | 'accepted'
            | 'in_progress'
            | 'delivered'
            | 'declined'
            | 'cancelled'
          estimated_days: number | null
          quoted_price: number | null
          quote_note: string | null
          quoted_at: string | null
          quoted_by: string | null
          buyer_name: string
          buyer_whatsapp: string
          assigned_admin_id: string | null
          route_target: 'owner' | 'admin' | null
          admin_note: string | null
          created_at: string
          updated_at: string
        }
        Insert: Record<string, unknown>
        Update: Record<string, unknown>
        Relationships: []
      }
      request_components: {
        Row: {
          id: string
          request_id: string
          component_id: string | null
          label: string
          price: number
          quantity: number
        }
        Insert: {
          request_id: string
          component_id?: string | null
          label: string
          price: number
          quantity?: number
        }
        Update: Partial<Database['public']['Tables']['request_components']['Insert']>
        Relationships: []
      }
      reviews: {
        Row: {
          id: string
          product_id: string | null
          author_name: string
          rating: number
          body: string
          status: 'pending' | 'published' | 'hidden'
          is_featured: boolean
          reviewed_by: string | null
          created_at: string
        }
        Insert: {
          product_id?: string | null
          author_name: string
          rating: number
          body: string
          status?: 'pending' | 'published' | 'hidden'
          is_featured?: boolean
        }
        Update: {
          product_id?: string | null
          author_name?: string
          rating?: number
          body?: string
          status?: 'pending' | 'published' | 'hidden'
          is_featured?: boolean
          reviewed_by?: string | null
        }
        Relationships: []
      }
      faqs: {
        Row: {
          id: string
          question: string
          answer: string
          sort_order: number
          is_published: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          question: string
          answer: string
          sort_order?: number
          is_published?: boolean
        }
        Update: Partial<Database['public']['Tables']['faqs']['Insert']>
        Relationships: []
      }
      announcements: {
        Row: {
          id: string
          title: string
          body: string
          level: 'info' | 'warning' | 'success'
          is_published: boolean
          published_at: string | null
          created_at: string
        }
        Insert: {
          title: string
          body: string
          level?: 'info' | 'warning' | 'success'
          is_published?: boolean
          published_at?: string | null
        }
        Update: Partial<Database['public']['Tables']['announcements']['Insert']>
        Relationships: []
      }
      admin_duty: {
        Row: {
          admin_id: string
          status: 'online' | 'busy' | 'offline'
          note: string | null
          last_active_at: string
          updated_at: string
        }
        Insert: {
          admin_id: string
          status?: 'online' | 'busy' | 'offline'
          note?: string | null
          last_active_at?: string
        }
        Update: Partial<Database['public']['Tables']['admin_duty']['Insert']>
        Relationships: []
      }
      monthly_reports: {
        Row: {
          id: string
          period: string
          revenue: number
          order_count: number
          delivered_count: number
          cancelled_count: number
          request_count: number
          request_revenue: number
          best_sellers: Json
          storage_path: string | null
          purged_at: string | null
          generated_by: string | null
          created_at: string
        }
        Insert: {
          period: string
          revenue?: number
          order_count?: number
          delivered_count?: number
          cancelled_count?: number
          request_count?: number
          request_revenue?: number
          best_sellers?: Json
          storage_path?: string | null
          generated_by?: string | null
        }
        Update: Partial<Database['public']['Tables']['monthly_reports']['Insert']>
        Relationships: []
      }
      audit_log: {
        Row: {
          id: string
          actor_id: string | null
          actor_phone: string | null
          action: string
          entity: string
          entity_id: string | null
          detail: Json
          created_at: string
        }
        Insert: {
          actor_id?: string | null
          actor_phone?: string | null
          action: string
          entity: string
          entity_id?: string | null
          detail?: Json
        }
        Update: Record<string, unknown>
        Relationships: []
      }
      whatsapp_dispatch: {
        Row: {
          id: string
          order_id: string | null
          request_id: string | null
          target_role: 'owner' | 'admin'
          target_phone: string
          message: string
          channel: string
          delivered: boolean
          created_at: string
        }
        Insert: {
          order_id?: string | null
          request_id?: string | null
          target_role: 'owner' | 'admin'
          target_phone: string
          message: string
          channel?: string
          delivered?: boolean
        }
        Update: Partial<Database['public']['Tables']['whatsapp_dispatch']['Insert']>
        Relationships: []
      }
    }
    Views: {
      product_catalog: {
        Row: Database['public']['Tables']['products']['Row'] & {
          sold_slots: number
          reserved_slots: number
          available_slots: number
          sales_count: number
          rating_average: number | null
          rating_count: number
        }
        Relationships: []
      }
    }
    Functions: {
      checkout_create_order: {
        Args: {
          p_product_id: string
          p_quantity: number
          p_buyer_name: string
          p_buyer_whatsapp: string
          p_buyer_note?: string | null
        }
        Returns: {
          order_id: string
          order_code: string
          total_price: number
          expires_at: string
          route_target: 'owner' | 'admin'
        }[]
      }
      checkout_attach_payment: {
        Args: { p_order_code: string; p_proof_path: string; p_reference?: string | null }
        Returns: string
      }
      create_custom_request: {
        Args: {
          p_kind: 'from_zero' | 'modify'
          p_title: string
          p_description: string
          p_buyer_name: string
          p_buyer_whatsapp: string
          p_base_product_id?: string | null
          p_components?: Json
          p_files?: string[]
        }
        Returns: {
          request_id: string
          request_code: string
          tracking_token: string
          estimated_price: number | null
          route_target: 'owner' | 'admin'
        }[]
      }
      submit_review: {
        Args: {
          p_product_id: string | null
          p_author_name: string
          p_rating: number
          p_body: string
        }
        Returns: string
      }
      buyer_request_status: {
        Args: { p_request_code: string; p_token: string }
        Returns: {
          request_code: string
          title: string
          status: string
          estimated_days: number | null
          quoted_price: number | null
          quote_note: string | null
          components: Json
          updated_at: string
        }[]
      }
      admin_set_order_status: {
        Args: {
          p_order_id: string
          p_status: string
          p_note?: string | null
        }
        Returns: Json
      }
      admin_quote_request: {
        Args: {
          p_request_id: string
          p_price: number
          p_days: number
          p_note?: string | null
        }
        Returns: Json
      }
      public_duty_status: {
        Args: Record<string, never>
        Returns: {
          role: 'owner' | 'admin'
          is_live: boolean
          note: string | null
          updated_at: string
        }[]
      }
      expire_stale_orders: {
        Args: Record<string, never>
        Returns: number
      }
      public_order_lookup: {
        Args: { p_order_code: string }
        Returns: {
          order_code: string
          product_name: string
          product_sku: string
          quantity: number
          total_price: number
          buyer_name: string
          status: 'pending' | 'payment_review' | 'paid' | 'delivered' | 'cancelled' | 'expired'
          has_proof: boolean
          route_target: 'owner' | 'admin' | null
          expires_at: string
          paid_at: string | null
          delivered_at: string | null
          created_at: string
        }[]
      }
      purge_archived_orders: {
        Args: { p_period: string }
        Returns: number
      }
      product_stock: {
        Args: Record<string, never>
        Returns: {
          product_id: string
          sold_slots: number
          reserved_slots: number
          available_slots: number
        }[]
      }
    }
    Enums: {
      user_role: 'owner' | 'admin'
      product_category: 'samp_skins' | 'tools' | 'other'
      order_status: 'pending' | 'payment_review' | 'paid' | 'delivered' | 'cancelled' | 'expired'
      duty_status: 'online' | 'busy' | 'offline'
      request_kind: 'from_zero' | 'modify'
      request_status:
        | 'submitted'
        | 'reviewing'
        | 'quoted'
        | 'accepted'
        | 'in_progress'
        | 'delivered'
        | 'declined'
        | 'cancelled'
      review_status: 'pending' | 'published' | 'hidden'
      announcement_level: 'info' | 'warning' | 'success'
      route_target: 'owner' | 'admin'
      slot_state: 'available' | 'reserved' | 'sold'
    }
    CompositeTypes: Record<string, never>
  }
}

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row']
export type Views<T extends keyof Database['public']['Views']> = Database['public']['Views'][T]['Row']
