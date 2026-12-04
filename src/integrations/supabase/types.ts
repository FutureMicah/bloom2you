export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      account_deletions: {
        Row: {
          created_at: string
          id: string
          note: string | null
          purge_after: string
          purged_at: string | null
          requested_by: string | null
          restored_at: string | null
          snapshot: NonNullable<Json>
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          note?: string | null
          purge_after: string
          purged_at?: string | null
          requested_by?: string | null
          restored_at?: string | null
          snapshot?: NonNullable<Json>
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          note?: string | null
          purge_after?: string
          purged_at?: string | null
          requested_by?: string | null
          restored_at?: string | null
          snapshot?: NonNullable<Json>
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      achievements: {
        Row: {
          badge_key: string
          badge_name: string
          description: string | null
          earned_at: string | null
          id: string
          user_id: string
          xp: number | null
        }
        ComputedFields: never
        Insert: {
          badge_key: string
          badge_name: string
          description?: string | null
          earned_at?: string | null
          id?: string
          user_id: string
          xp?: number | null
        }
        Update: {
          badge_key?: string
          badge_name?: string
          description?: string | null
          earned_at?: string | null
          id?: string
          user_id?: string
          xp?: number | null
        }
        Relationships: []
      }
      address_blacklist: {
        Row: {
          address: string
          asset_symbol: string | null
          created_at: string
          created_by: string | null
          id: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          address: string
          asset_symbol?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          reason?: string | null
        }
        Update: {
          address?: string
          asset_symbol?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          reason?: string | null
        }
        Relationships: []
      }
      address_book: {
        Row: {
          address: string
          asset_symbol: string
          created_at: string
          id: string
          is_favorite: boolean
          label: string
          memo: string | null
          network: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address: string
          asset_symbol: string
          created_at?: string
          id?: string
          is_favorite?: boolean
          label: string
          memo?: string | null
          network?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string
          asset_symbol?: string
          created_at?: string
          id?: string
          is_favorite?: boolean
          label?: string
          memo?: string | null
          network?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_privileges: {
        Row: {
          can_change_status: boolean
          can_delete_account: boolean
          can_zero_balance: boolean
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          can_change_status?: boolean
          can_delete_account?: boolean
          can_zero_balance?: boolean
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          can_change_status?: boolean
          can_delete_account?: boolean
          can_zero_balance?: boolean
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_ui_settings: {
        Row: {
          id: string
          keyname: string
          updated_at: string | null
          updated_by: string | null
          value_json: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          id?: string
          keyname: string
          updated_at?: string | null
          updated_by?: string | null
          value_json: NonNullable<Json>
        }
        Update: {
          id?: string
          keyname?: string
          updated_at?: string | null
          updated_by?: string | null
          value_json?: NonNullable<Json>
        }
        Relationships: []
      }
      assets: {
        Row: {
          coingecko_id: string
          created_at: string | null
          decimals: number
          is_active: boolean
          logo_url: string | null
          name: string
          network: string | null
          rank: number | null
          symbol: string
        }
        ComputedFields: never
        Insert: {
          coingecko_id: string
          created_at?: string | null
          decimals?: number
          is_active?: boolean
          logo_url?: string | null
          name: string
          network?: string | null
          rank?: number | null
          symbol: string
        }
        Update: {
          coingecko_id?: string
          created_at?: string | null
          decimals?: number
          is_active?: boolean
          logo_url?: string | null
          name?: string
          network?: string | null
          rank?: number | null
          symbol?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          attachment_name: string | null
          attachment_type: string | null
          attachment_url: string | null
          content: string | null
          conversation_user_id: string
          created_at: string
          id: string
          read_by_admin: boolean
          read_by_user: boolean
          sender_id: string
          sender_role: string
        }
        ComputedFields: never
        Insert: {
          attachment_name?: string | null
          attachment_type?: string | null
          attachment_url?: string | null
          content?: string | null
          conversation_user_id: string
          created_at?: string
          id?: string
          read_by_admin?: boolean
          read_by_user?: boolean
          sender_id: string
          sender_role: string
        }
        Update: {
          attachment_name?: string | null
          attachment_type?: string | null
          attachment_url?: string | null
          content?: string | null
          conversation_user_id?: string
          created_at?: string
          id?: string
          read_by_admin?: boolean
          read_by_user?: boolean
          sender_id?: string
          sender_role?: string
        }
        Relationships: []
      }
      cms_pages: {
        Row: {
          body: string | null
          created_at: string | null
          created_by: string | null
          id: string
          is_published: boolean | null
          meta: Json | null
          slug: string
          title: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_published?: boolean | null
          meta?: Json | null
          slug: string
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_published?: boolean | null
          meta?: Json | null
          slug?: string
          title?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      deposits: {
        Row: {
          amount: number
          created_at: string | null
          currency: string | null
          id: string
          status: Database["public"]["Enums"]["transaction_status"] | null
          txhash: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string | null
          currency?: string | null
          id?: string
          status?: Database["public"]["Enums"]["transaction_status"] | null
          txhash?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          currency?: string | null
          id?: string
          status?: Database["public"]["Enums"]["transaction_status"] | null
          txhash?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deposits_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      fee_config: {
        Row: {
          id: string
          max_withdrawal: number
          min_withdrawal: number
          scope: string
          swap_fee_pct: number
          updated_at: string
          withdrawal_fee: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          max_withdrawal?: number
          min_withdrawal?: number
          scope: string
          swap_fee_pct?: number
          updated_at?: string
          withdrawal_fee?: number
        }
        Update: {
          id?: string
          max_withdrawal?: number
          min_withdrawal?: number
          scope?: string
          swap_fee_pct?: number
          updated_at?: string
          withdrawal_fee?: number
        }
        Relationships: []
      }
      goals: {
        Row: {
          category: string | null
          created_at: string | null
          current_amount: number | null
          icon: string | null
          id: string
          target_amount: number
          target_date: string | null
          title: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          current_amount?: number | null
          icon?: string | null
          id?: string
          target_amount: number
          target_date?: string | null
          title: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          category?: string | null
          created_at?: string | null
          current_amount?: number | null
          icon?: string | null
          id?: string
          target_amount?: number
          target_date?: string | null
          title?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      internal_transfers: {
        Row: {
          admin_note: string | null
          amount: number
          approved_at: string | null
          approved_by: string | null
          created_at: string
          currency: string
          id: string
          note: string | null
          recipient_bloom_id: string
          recipient_id: string
          sender_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          amount: number
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          currency?: string
          id?: string
          note?: string | null
          recipient_bloom_id: string
          recipient_id: string
          sender_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          admin_note?: string | null
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          currency?: string
          id?: string
          note?: string | null
          recipient_bloom_id?: string
          recipient_id?: string
          sender_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "internal_transfers_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "internal_transfers_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      investment_plans: {
        Row: {
          created_at: string | null
          description: string | null
          duration_days: number
          id: string
          is_featured: boolean
          management_fee_pct: number
          max_amount: number
          min_amount: number
          name: string
          payout_frequency: string
          risk_level: string
          roi_percent: number
          status: boolean | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          duration_days: number
          id?: string
          is_featured?: boolean
          management_fee_pct?: number
          max_amount: number
          min_amount: number
          name: string
          payout_frequency?: string
          risk_level?: string
          roi_percent: number
          status?: boolean | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          duration_days?: number
          id?: string
          is_featured?: boolean
          management_fee_pct?: number
          max_amount?: number
          min_amount?: number
          name?: string
          payout_frequency?: string
          risk_level?: string
          roi_percent?: number
          status?: boolean | null
          updated_at?: string | null
        }
        Relationships: []
      }
      investments: {
        Row: {
          amount: number
          created_at: string | null
          end_date: string | null
          id: string
          plan_id: string
          profit_earned: number | null
          start_date: string | null
          status: Database["public"]["Enums"]["investment_status"] | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string | null
          end_date?: string | null
          id?: string
          plan_id: string
          profit_earned?: number | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["investment_status"] | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          end_date?: string | null
          id?: string
          plan_id?: string
          profit_earned?: number | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["investment_status"] | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "investments_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "investment_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "investments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      kyc_documents: {
        Row: {
          doc_type: string
          file_path: string
          id: string
          reviewed_at: string | null
          status: Database["public"]["Enums"]["transaction_status"] | null
          submitted_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          doc_type: string
          file_path: string
          id?: string
          reviewed_at?: string | null
          status?: Database["public"]["Enums"]["transaction_status"] | null
          submitted_at?: string | null
          user_id: string
        }
        Update: {
          doc_type?: string
          file_path?: string
          id?: string
          reviewed_at?: string | null
          status?: Database["public"]["Enums"]["transaction_status"] | null
          submitted_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kyc_documents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      launchpad_projects: {
        Row: {
          allocation_per_user: number | null
          created_at: string | null
          description: string | null
          end_at: string | null
          id: string
          metadata: Json | null
          name: string
          price: number | null
          start_at: string | null
          status: string | null
          token_id: string | null
          total_supply: number | null
          updated_at: string | null
          vesting: Json | null
          whitelist: Json | null
        }
        ComputedFields: never
        Insert: {
          allocation_per_user?: number | null
          created_at?: string | null
          description?: string | null
          end_at?: string | null
          id?: string
          metadata?: Json | null
          name: string
          price?: number | null
          start_at?: string | null
          status?: string | null
          token_id?: string | null
          total_supply?: number | null
          updated_at?: string | null
          vesting?: Json | null
          whitelist?: Json | null
        }
        Update: {
          allocation_per_user?: number | null
          created_at?: string | null
          description?: string | null
          end_at?: string | null
          id?: string
          metadata?: Json | null
          name?: string
          price?: number | null
          start_at?: string | null
          status?: string | null
          token_id?: string | null
          total_supply?: number | null
          updated_at?: string | null
          vesting?: Json | null
          whitelist?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "launchpad_projects_token_id_fkey"
            columns: ["token_id"]
            isOneToOne: false
            referencedRelation: "tokens"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_articles: {
        Row: {
          category: string | null
          content: string | null
          cover_emoji: string | null
          created_at: string | null
          excerpt: string | null
          id: string
          is_published: boolean | null
          read_time: number | null
          title: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          content?: string | null
          cover_emoji?: string | null
          created_at?: string | null
          excerpt?: string | null
          id?: string
          is_published?: boolean | null
          read_time?: number | null
          title: string
        }
        Update: {
          category?: string | null
          content?: string | null
          cover_emoji?: string | null
          created_at?: string | null
          excerpt?: string | null
          id?: string
          is_published?: boolean | null
          read_time?: number | null
          title?: string
        }
        Relationships: []
      }
      ncf_action_logs: {
        Row: {
          action_key: string | null
          admin_id: string | null
          created_at: string | null
          id: string
          new_value: string | null
          note: string | null
          old_value: string | null
        }
        ComputedFields: never
        Insert: {
          action_key?: string | null
          admin_id?: string | null
          created_at?: string | null
          id?: string
          new_value?: string | null
          note?: string | null
          old_value?: string | null
        }
        Update: {
          action_key?: string | null
          admin_id?: string | null
          created_at?: string | null
          id?: string
          new_value?: string | null
          note?: string | null
          old_value?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string | null
          id: string
          link: string | null
          message: string | null
          read: boolean | null
          title: string
          type: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          link?: string | null
          message?: string | null
          read?: boolean | null
          title: string
          type?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          link?: string | null
          message?: string | null
          read?: boolean | null
          title?: string
          type?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          amount: number
          avg_fill_price: number | null
          base_symbol: string
          created_at: string | null
          filled: number
          id: string
          order_type: string
          pair: string
          price: number | null
          quote_symbol: string
          side: string
          status: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          avg_fill_price?: number | null
          base_symbol: string
          created_at?: string | null
          filled?: number
          id?: string
          order_type: string
          pair: string
          price?: number | null
          quote_symbol: string
          side: string
          status?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          avg_fill_price?: number | null
          base_symbol?: string
          created_at?: string | null
          filled?: number
          id?: string
          order_type?: string
          pair?: string
          price?: number | null
          quote_symbol?: string
          side?: string
          status?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      p2p_orders: {
        Row: {
          amount: number
          buyer_id: string | null
          created_at: string | null
          escrow_released: boolean | null
          id: string
          payment_method: string | null
          price: number
          seller_id: string | null
          status: string | null
          token_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          buyer_id?: string | null
          created_at?: string | null
          escrow_released?: boolean | null
          id?: string
          payment_method?: string | null
          price: number
          seller_id?: string | null
          status?: string | null
          token_id?: string | null
          updated_at?: string | null
        }
        Update: {
          amount?: number
          buyer_id?: string | null
          created_at?: string | null
          escrow_released?: boolean | null
          id?: string
          payment_method?: string | null
          price?: number
          seller_id?: string | null
          status?: string | null
          token_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "p2p_orders_token_id_fkey"
            columns: ["token_id"]
            isOneToOne: false
            referencedRelation: "tokens"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_gateways: {
        Row: {
          created_at: string | null
          currency: string
          id: string
          name: string
          status: boolean | null
          updated_at: string | null
          wallet_address: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          currency: string
          id?: string
          name: string
          status?: boolean | null
          updated_at?: string | null
          wallet_address?: string | null
        }
        Update: {
          created_at?: string | null
          currency?: string
          id?: string
          name?: string
          status?: boolean | null
          updated_at?: string | null
          wallet_address?: string | null
        }
        Relationships: []
      }
      portfolio_snapshots: {
        Row: {
          balance: number
          created_at: string | null
          id: string
          invested: number | null
          profit: number | null
          snapshot_date: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance: number
          created_at?: string | null
          id?: string
          invested?: number | null
          profit?: number | null
          snapshot_date?: string | null
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string | null
          id?: string
          invested?: number | null
          profit?: number | null
          snapshot_date?: string | null
          user_id?: string
        }
        Relationships: []
      }
      premium_plans: {
        Row: {
          created_at: string | null
          duration_days: number | null
          features: string | null
          id: string
          name: string
          price_usd: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          duration_days?: number | null
          features?: string | null
          id?: string
          name: string
          price_usd: number
        }
        Update: {
          created_at?: string | null
          duration_days?: number | null
          features?: string | null
          id?: string
          name?: string
          price_usd?: number
        }
        Relationships: []
      }
      premium_purchases: {
        Row: {
          amount_usd: number
          created_at: string | null
          currency: string
          id: string
          plan_id: string
          status: Database["public"]["Enums"]["transaction_status"] | null
          txhash: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_usd: number
          created_at?: string | null
          currency: string
          id?: string
          plan_id: string
          status?: Database["public"]["Enums"]["transaction_status"] | null
          txhash?: string | null
          user_id: string
        }
        Update: {
          amount_usd?: number
          created_at?: string | null
          currency?: string
          id?: string
          plan_id?: string
          status?: Database["public"]["Enums"]["transaction_status"] | null
          txhash?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "premium_purchases_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "premium_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "premium_purchases_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      price_alerts: {
        Row: {
          created_at: string | null
          direction: string
          id: string
          symbol: string
          target_price: number
          triggered: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          direction: string
          id?: string
          symbol: string
          target_price: number
          triggered?: boolean
          user_id: string
        }
        Update: {
          created_at?: string | null
          direction?: string
          id?: string
          symbol?: string
          target_price?: number
          triggered?: boolean
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          account_status: string
          balance: number | null
          bloom_id: string | null
          created_at: string | null
          full_name: string | null
          id: string
          ip_address: string | null
          is_premium: boolean | null
          last_login: string | null
          phone: string | null
          premium_expires: string | null
          premium_since: string | null
          premium_txhash: string | null
          referral_code: string | null
          referred_by: string | null
          status_changed_at: string | null
          status_changed_by: string | null
          status_note: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          account_status?: string
          balance?: number | null
          bloom_id?: string | null
          created_at?: string | null
          full_name?: string | null
          id: string
          ip_address?: string | null
          is_premium?: boolean | null
          last_login?: string | null
          phone?: string | null
          premium_expires?: string | null
          premium_since?: string | null
          premium_txhash?: string | null
          referral_code?: string | null
          referred_by?: string | null
          status_changed_at?: string | null
          status_changed_by?: string | null
          status_note?: string | null
          updated_at?: string | null
        }
        Update: {
          account_status?: string
          balance?: number | null
          bloom_id?: string | null
          created_at?: string | null
          full_name?: string | null
          id?: string
          ip_address?: string | null
          is_premium?: boolean | null
          last_login?: string | null
          phone?: string | null
          premium_expires?: string | null
          premium_since?: string | null
          premium_txhash?: string | null
          referral_code?: string | null
          referred_by?: string | null
          status_changed_at?: string | null
          status_changed_by?: string | null
          status_note?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      promo_codes: {
        Row: {
          bonus_amount: number
          code: string
          created_at: string
          description: string | null
          expires_at: string | null
          id: string
          is_active: boolean
          min_investment: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bonus_amount?: number
          code: string
          created_at?: string
          description?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          min_investment?: number
          updated_at?: string
        }
        Update: {
          bonus_amount?: number
          code?: string
          created_at?: string
          description?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          min_investment?: number
          updated_at?: string
        }
        Relationships: []
      }
      referral_tiers: {
        Row: {
          commission_percent: number
          created_at: string | null
          id: string
          level: number
          min_referrals: number | null
          name: string
        }
        ComputedFields: never
        Insert: {
          commission_percent: number
          created_at?: string | null
          id?: string
          level: number
          min_referrals?: number | null
          name: string
        }
        Update: {
          commission_percent?: number
          created_at?: string | null
          id?: string
          level?: number
          min_referrals?: number | null
          name?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          commission: number | null
          created_at: string | null
          id: string
          referred_id: string
          referrer_id: string
        }
        ComputedFields: never
        Insert: {
          commission?: number | null
          created_at?: string | null
          id?: string
          referred_id: string
          referrer_id: string
        }
        Update: {
          commission?: number | null
          created_at?: string | null
          id?: string
          referred_id?: string
          referrer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrals_referred_id_fkey"
            columns: ["referred_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      settings: {
        Row: {
          created_at: string | null
          currency: string | null
          id: string
          logo: string | null
          site_email: string | null
          site_name: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          currency?: string | null
          id?: string
          logo?: string | null
          site_email?: string | null
          site_name?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          currency?: string | null
          id?: string
          logo?: string | null
          site_email?: string | null
          site_name?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      signup_failures: {
        Row: {
          context: Json | null
          created_at: string
          email: string | null
          error_code: string | null
          error_message: string | null
          id: string
          step: string
        }
        ComputedFields: never
        Insert: {
          context?: Json | null
          created_at?: string
          email?: string | null
          error_code?: string | null
          error_message?: string | null
          id?: string
          step: string
        }
        Update: {
          context?: Json | null
          created_at?: string
          email?: string | null
          error_code?: string | null
          error_message?: string | null
          id?: string
          step?: string
        }
        Relationships: []
      }
      support_tickets: {
        Row: {
          created_at: string | null
          id: string
          message: string
          status: string | null
          subject: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          message: string
          status?: string | null
          subject: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          message?: string
          status?: string | null
          subject?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      swaps: {
        Row: {
          created_at: string | null
          fee: number
          from_amount: number
          from_asset: string
          id: string
          rate: number
          to_amount: number
          to_asset: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          fee?: number
          from_amount: number
          from_asset: string
          id?: string
          rate: number
          to_amount: number
          to_asset: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          fee?: number
          from_amount?: number
          from_asset?: string
          id?: string
          rate?: number
          to_amount?: number
          to_asset?: string
          user_id?: string
        }
        Relationships: []
      }
      tokens: {
        Row: {
          confirmations_required: number | null
          contract_address: string | null
          created_at: string | null
          decimals: number | null
          explorer_url: string | null
          id: string
          logo_url: string | null
          metadata: Json | null
          min_deposit: number | null
          min_withdraw: number | null
          name: string
          network: string | null
          status: string | null
          symbol: string
          updated_at: string | null
          withdraw_fee: number | null
          withdraw_fee_type: string | null
        }
        ComputedFields: never
        Insert: {
          confirmations_required?: number | null
          contract_address?: string | null
          created_at?: string | null
          decimals?: number | null
          explorer_url?: string | null
          id?: string
          logo_url?: string | null
          metadata?: Json | null
          min_deposit?: number | null
          min_withdraw?: number | null
          name: string
          network?: string | null
          status?: string | null
          symbol: string
          updated_at?: string | null
          withdraw_fee?: number | null
          withdraw_fee_type?: string | null
        }
        Update: {
          confirmations_required?: number | null
          contract_address?: string | null
          created_at?: string | null
          decimals?: number | null
          explorer_url?: string | null
          id?: string
          logo_url?: string | null
          metadata?: Json | null
          min_deposit?: number | null
          min_withdraw?: number | null
          name?: string
          network?: string | null
          status?: string | null
          symbol?: string
          updated_at?: string | null
          withdraw_fee?: number | null
          withdraw_fee_type?: string | null
        }
        Relationships: []
      }
      trades: {
        Row: {
          amount: number
          executed_at: string | null
          fee: number
          fee_asset: string | null
          id: string
          order_id: string | null
          pair: string
          price: number
          side: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          executed_at?: string | null
          fee?: number
          fee_asset?: string | null
          id?: string
          order_id?: string | null
          pair: string
          price: number
          side: string
          user_id: string
        }
        Update: {
          amount?: number
          executed_at?: string | null
          fee?: number
          fee_asset?: string | null
          id?: string
          order_id?: string | null
          pair?: string
          price?: number
          side?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trades_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      trading_pairs: {
        Row: {
          base_token_id: string | null
          created_at: string | null
          id: string
          lot_size: number | null
          maker_fee: number | null
          max_order: number | null
          metadata: Json | null
          min_order: number | null
          quote_token_id: string | null
          status: string | null
          symbol: string
          taker_fee: number | null
          tick_size: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          base_token_id?: string | null
          created_at?: string | null
          id?: string
          lot_size?: number | null
          maker_fee?: number | null
          max_order?: number | null
          metadata?: Json | null
          min_order?: number | null
          quote_token_id?: string | null
          status?: string | null
          symbol: string
          taker_fee?: number | null
          tick_size?: number | null
          updated_at?: string | null
        }
        Update: {
          base_token_id?: string | null
          created_at?: string | null
          id?: string
          lot_size?: number | null
          maker_fee?: number | null
          max_order?: number | null
          metadata?: Json | null
          min_order?: number | null
          quote_token_id?: string | null
          status?: string | null
          symbol?: string
          taker_fee?: number | null
          tick_size?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "trading_pairs_base_token_id_fkey"
            columns: ["base_token_id"]
            isOneToOne: false
            referencedRelation: "tokens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trading_pairs_quote_token_id_fkey"
            columns: ["quote_token_id"]
            isOneToOne: false
            referencedRelation: "tokens"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          amount: number
          created_at: string | null
          description: string | null
          id: string
          type: Database["public"]["Enums"]["transaction_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string | null
          description?: string | null
          id?: string
          type: Database["public"]["Enums"]["transaction_type"]
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          description?: string | null
          id?: string
          type?: Database["public"]["Enums"]["transaction_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_promos: {
        Row: {
          bonus_amount: number
          created_at: string
          credited_at: string | null
          id: string
          min_investment: number
          promo_code: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bonus_amount?: number
          created_at?: string
          credited_at?: string | null
          id?: string
          min_investment?: number
          promo_code: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          bonus_amount?: number
          created_at?: string
          credited_at?: string | null
          id?: string
          min_investment?: number
          promo_code?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wallet_addresses: {
        Row: {
          address: string
          asset_symbol: string
          created_at: string | null
          id: string
          network: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address: string
          asset_symbol: string
          created_at?: string | null
          id?: string
          network?: string
          user_id: string
        }
        Update: {
          address?: string
          asset_symbol?: string
          created_at?: string | null
          id?: string
          network?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_addresses_asset_symbol_fkey"
            columns: ["asset_symbol"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["symbol"]
          },
        ]
      }
      wallet_balances: {
        Row: {
          asset_symbol: string
          available: number
          id: string
          locked: number
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          asset_symbol: string
          available?: number
          id?: string
          locked?: number
          updated_at?: string | null
          user_id: string
        }
        Update: {
          asset_symbol?: string
          available?: number
          id?: string
          locked?: number
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_balances_asset_symbol_fkey"
            columns: ["asset_symbol"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["symbol"]
          },
        ]
      }
      watchlist: {
        Row: {
          created_at: string | null
          id: string
          name: string | null
          symbol: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          name?: string | null
          symbol: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string | null
          symbol?: string
          user_id?: string
        }
        Relationships: []
      }
      withdrawals: {
        Row: {
          amount: number
          created_at: string | null
          currency: string | null
          id: string
          status: Database["public"]["Enums"]["transaction_status"] | null
          updated_at: string | null
          user_id: string
          wallet_address: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string | null
          currency?: string | null
          id?: string
          status?: Database["public"]["Enums"]["transaction_status"] | null
          updated_at?: string | null
          user_id: string
          wallet_address: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          currency?: string | null
          id?: string
          status?: Database["public"]["Enums"]["transaction_status"] | null
          updated_at?: string | null
          user_id?: string
          wallet_address?: string
        }
        Relationships: [
          {
            foreignKeyName: "withdrawals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_resend_welcome: { Args: { _user_id: string }; Returns: undefined }
      admin_restore_account: {
        Args: { _note?: string; _user_id: string }
        Returns: undefined
      }
      admin_schedule_account_deletion: {
        Args: { _grace_days?: number; _note?: string; _user_id: string }
        Returns: string
      }
      admin_set_account_status: {
        Args: { _note?: string; _status: string; _user_id: string }
        Returns: undefined
      }
      admin_zero_wallet_balance: {
        Args: { _note?: string; _user_id: string }
        Returns: undefined
      }
      create_investment: {
        Args: { _amount: number; _plan_id: string }
        Returns: string
      }
      db_health_check: { Args: Record<PropertyKey, never>; Returns: Json }
      generate_bloom_id: { Args: Record<PropertyKey, never>; Returns: string }
      has_admin_privilege: {
        Args: { _privilege: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_super_admin: {
        Args: { _user_id: string }
        Returns: boolean
      }
      admin_list_role_assignments: {
        Args: { _search?: string | null; _limit?: number | null }
        Returns: {
          user_id: string
          email: string
          full_name: string | null
          bloom_id: string | null
          referral_code: string | null
          account_status: string
          roles: string[]
          created_at: string
        }[]
      }
      admin_set_user_role: {
        Args: { _user_id: string; _role: string; _note?: string | null }
        Returns: string
      }
    }
    Enums: {
      app_role: "admin" | "super_admin" | "user"
      investment_status: "active" | "completed" | "cancelled"
      transaction_status: "pending" | "approved" | "rejected"
      transaction_type:
        | "deposit"
        | "withdrawal"
        | "investment"
        | "profit"
        | "referral"
        | "premium"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "super_admin", "user"],
      investment_status: ["active", "completed", "cancelled"],
      transaction_status: ["pending", "approved", "rejected"],
      transaction_type: [
        "deposit",
        "withdrawal",
        "investment",
        "profit",
        "referral",
        "premium",
      ],
    },
  },
} as const
