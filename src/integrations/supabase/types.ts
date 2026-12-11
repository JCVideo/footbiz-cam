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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: string
          metadata: NonNullable<Json>
          organization_id: string | null
          resource_id: string | null
          resource_type: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          organization_id?: string | null
          resource_id?: string | null
          resource_type: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          organization_id?: string | null
          resource_id?: string | null
          resource_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_club_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bonus_proposals: {
        Row: {
          amount_per_player: number
          created_at: string
          decided_at: string | null
          decided_by: string | null
          id: string
          match_id: string
          note: string
          organization_id: string
          paid_at: string | null
          paid_by: string | null
          player_ids: string[]
          proposed_by: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["bonus_status"]
          total: number | null
        }
        ComputedFields: never
        Insert: {
          amount_per_player: number
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          match_id: string
          note?: string
          organization_id: string
          paid_at?: string | null
          paid_by?: string | null
          player_ids: string[]
          proposed_by?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["bonus_status"]
          total?: never
        }
        Update: {
          amount_per_player?: number
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          match_id?: string
          note?: string
          organization_id?: string
          paid_at?: string | null
          paid_by?: string | null
          player_ids?: string[]
          proposed_by?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["bonus_status"]
          total?: never
        }
        Relationships: [
          {
            foreignKeyName: "bonus_proposals_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bonus_proposals_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bonus_proposals_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_club_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_transactions: {
        Row: {
          amount: number
          approved_at: string | null
          approved_by: string | null
          category: string
          created_at: string
          created_by: string
          currency: string
          description: string
          id: string
          organization_id: string
          paid_at: string | null
          paid_by: string | null
          source_bonus_id: string | null
          status: Database["public"]["Enums"]["tx_status"]
          tx_date: string
          type: Database["public"]["Enums"]["tx_type"]
        }
        ComputedFields: never
        Insert: {
          amount: number
          approved_at?: string | null
          approved_by?: string | null
          category: string
          created_at?: string
          created_by?: string
          currency?: string
          description: string
          id?: string
          organization_id: string
          paid_at?: string | null
          paid_by?: string | null
          source_bonus_id?: string | null
          status?: Database["public"]["Enums"]["tx_status"]
          tx_date?: string
          type: Database["public"]["Enums"]["tx_type"]
        }
        Update: {
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          category?: string
          created_at?: string
          created_by?: string
          currency?: string
          description?: string
          id?: string
          organization_id?: string
          paid_at?: string | null
          paid_by?: string | null
          source_bonus_id?: string | null
          status?: Database["public"]["Enums"]["tx_status"]
          tx_date?: string
          type?: Database["public"]["Enums"]["tx_type"]
        }
        Relationships: [
          {
            foreignKeyName: "financial_transactions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_club_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          competition: string
          created_at: string
          goals_against: number | null
          goals_for: number | null
          id: string
          is_home: boolean
          match_date: string
          opponent: string
          organization_id: string
          recorded_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          competition?: string
          created_at?: string
          goals_against?: number | null
          goals_for?: number | null
          id?: string
          is_home?: boolean
          match_date: string
          opponent: string
          organization_id: string
          recorded_by?: string | null
          status?: string
        }
        Update: {
          competition?: string
          created_at?: string
          goals_against?: number | null
          goals_for?: number | null
          id?: string
          is_home?: boolean
          match_date?: string
          opponent?: string
          organization_id?: string
          recorded_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "matches_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_club_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      news_posts: {
        Row: {
          body: string
          created_at: string
          created_by: string
          id: string
          is_published: boolean
          organization_id: string
          published_at: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          created_by?: string
          id?: string
          is_published?: boolean
          organization_id: string
          published_at?: string | null
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string
          id?: string
          is_published?: boolean
          organization_id?: string
          published_at?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_posts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "news_posts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_club_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          id: string
          order_id: string
          product_id: string | null
          product_name: string
          quantity: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          order_id: string
          product_id?: string | null
          product_name: string
          quantity: number
          unit_price: number
        }
        Update: {
          id?: string
          order_id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          buyer_id: string
          created_at: string
          currency: string
          id: string
          note: string
          seller_id: string
          status: Database["public"]["Enums"]["order_status"]
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          buyer_id: string
          created_at?: string
          currency?: string
          id?: string
          note?: string
          seller_id: string
          status?: Database["public"]["Enums"]["order_status"]
          total: number
          updated_at?: string
        }
        Update: {
          buyer_id?: string
          created_at?: string
          currency?: string
          id?: string
          note?: string
          seller_id?: string
          status?: Database["public"]["Enums"]["order_status"]
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "public_club_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          created_at: string
          id: string
          organization_id: string
          role: Database["public"]["Enums"]["member_role"]
          status: Database["public"]["Enums"]["member_status"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          organization_id: string
          role: Database["public"]["Enums"]["member_role"]
          status?: Database["public"]["Enums"]["member_status"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string
          role?: Database["public"]["Enums"]["member_role"]
          status?: Database["public"]["Enums"]["member_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_club_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          alias: string
          city: string
          contact_email: string
          created_at: string
          created_by: string | null
          description: string
          founded: string
          id: string
          is_published: boolean
          name: string
          region: string
          stadium: string
          type: Database["public"]["Enums"]["org_type"]
          updated_at: string
          verification_status: Database["public"]["Enums"]["verification_status"]
        }
        ComputedFields: never
        Insert: {
          alias?: string
          city?: string
          contact_email?: string
          created_at?: string
          created_by?: string | null
          description?: string
          founded?: string
          id?: string
          is_published?: boolean
          name: string
          region?: string
          stadium?: string
          type: Database["public"]["Enums"]["org_type"]
          updated_at?: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
        }
        Update: {
          alias?: string
          city?: string
          contact_email?: string
          created_at?: string
          created_by?: string | null
          description?: string
          founded?: string
          id?: string
          is_published?: boolean
          name?: string
          region?: string
          stadium?: string
          type?: Database["public"]["Enums"]["org_type"]
          updated_at?: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
        }
        Relationships: []
      }
      players: {
        Row: {
          created_at: string
          full_name: string
          id: string
          is_public: boolean
          organization_id: string
          position: string
          shirt_number: number | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name: string
          id?: string
          is_public?: boolean
          organization_id: string
          position?: string
          shirt_number?: number | null
          status?: string
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          is_public?: boolean
          organization_id?: string
          position?: string
          shirt_number?: number | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "players_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "players_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_club_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          category: string
          created_at: string
          currency: string
          description: string
          id: string
          is_published: boolean
          name: string
          organization_id: string
          price: number
          stock: number
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          currency?: string
          description?: string
          id?: string
          is_published?: boolean
          name: string
          organization_id: string
          price: number
          stock?: number
        }
        Update: {
          category?: string
          created_at?: string
          currency?: string
          description?: string
          id?: string
          is_published?: boolean
          name?: string
          organization_id?: string
          price?: number
          stock?: number
        }
        Relationships: [
          {
            foreignKeyName: "products_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_club_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string
          id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
        }
        Relationships: []
      }
      sponsorship_opportunities: {
        Row: {
          budget_note: string
          category: string
          created_at: string
          description: string
          has_jersey_preview: boolean
          id: string
          is_published: boolean
          organization_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          budget_note?: string
          category: string
          created_at?: string
          description?: string
          has_jersey_preview?: boolean
          id?: string
          is_published?: boolean
          organization_id: string
          title: string
        }
        Update: {
          budget_note?: string
          category?: string
          created_at?: string
          description?: string
          has_jersey_preview?: boolean
          id?: string
          is_published?: boolean
          organization_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "sponsorship_opportunities_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sponsorship_opportunities_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_club_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sponsorship_proposals: {
        Row: {
          budget: number | null
          club_id: string
          company_id: string
          created_at: string
          created_by: string
          duration: string
          id: string
          objective: string
          opportunity_id: string | null
          status: Database["public"]["Enums"]["proposal_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          budget?: number | null
          club_id: string
          company_id: string
          created_at?: string
          created_by?: string
          duration?: string
          id?: string
          objective: string
          opportunity_id?: string | null
          status?: Database["public"]["Enums"]["proposal_status"]
          updated_at?: string
        }
        Update: {
          budget?: number | null
          club_id?: string
          company_id?: string
          created_at?: string
          created_by?: string
          duration?: string
          id?: string
          objective?: string
          opportunity_id?: string | null
          status?: Database["public"]["Enums"]["proposal_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sponsorship_proposals_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sponsorship_proposals_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "public_club_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sponsorship_proposals_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sponsorship_proposals_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "public_club_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sponsorship_proposals_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "sponsorship_opportunities"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      verification_requests: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_note: string
          id: string
          message: string
          organization_id: string
          status: Database["public"]["Enums"]["verification_status"]
          submitted_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string
          id?: string
          message?: string
          organization_id: string
          status?: Database["public"]["Enums"]["verification_status"]
          submitted_by?: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string
          id?: string
          message?: string
          organization_id?: string
          status?: Database["public"]["Enums"]["verification_status"]
          submitted_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "verification_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "public_club_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      public_club_profiles: {
        Row: {
          alias: string | null
          city: string | null
          created_at: string | null
          description: string | null
          founded: string | null
          id: string | null
          is_published: boolean | null
          name: string | null
          region: string | null
          stadium: string | null
          updated_at: string | null
          verification_status:
            | Database["public"]["Enums"]["verification_status"]
            | null
        }
        ComputedFields: never
        Insert: {
          alias?: string | null
          city?: string | null
          created_at?: string | null
          description?: string | null
          founded?: string | null
          id?: string | null
          is_published?: boolean | null
          name?: string | null
          region?: string | null
          stadium?: string | null
          updated_at?: string | null
          verification_status?:
            | Database["public"]["Enums"]["verification_status"]
            | null
        }
        Update: {
          alias?: string | null
          city?: string | null
          created_at?: string | null
          description?: string | null
          founded?: string | null
          id?: string | null
          is_published?: boolean | null
          name?: string | null
          region?: string | null
          stadium?: string | null
          updated_at?: string | null
          verification_status?:
            | Database["public"]["Enums"]["verification_status"]
            | null
        }
        Relationships: []
      }
    }
    Functions: {
      add_member_by_email: {
        Args: {
          _email: string
          _org: string
          _role: Database["public"]["Enums"]["member_role"]
        }
        Returns: string
      }
      create_organization: {
        Args: {
          _city: string
          _description: string
          _name: string
          _region: string
          _role: Database["public"]["Enums"]["member_role"]
          _type: Database["public"]["Enums"]["org_type"]
        }
        Returns: string
      }
      decide_verification: {
        Args: {
          _decision: Database["public"]["Enums"]["verification_status"]
          _note: string
          _request: string
        }
        Returns: undefined
      }
      has_permission: {
        Args: { _org: string; _perm: string; _user: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_member: { Args: { _org: string; _user: string }; Returns: boolean }
      place_order: { Args: { _items: Json }; Returns: string }
      platform_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      propose_bonus: {
        Args: {
          _amount: number
          _match: string
          _note: string
          _players: string[]
        }
        Returns: string
      }
      record_match_result: {
        Args: { _against: number; _for: number; _match: string }
        Returns: undefined
      }
      role_permissions: {
        Args: { _role: Database["public"]["Enums"]["member_role"] }
        Returns: string[]
      }
      set_member_status: {
        Args: {
          _member: string
          _status: Database["public"]["Enums"]["member_status"]
        }
        Returns: undefined
      }
      submit_verification: {
        Args: { _message: string; _org: string }
        Returns: string
      }
      transition_bonus: {
        Args: { _action: string; _bonus: string }
        Returns: Database["public"]["Enums"]["bonus_status"]
      }
      transition_order: {
        Args: {
          _next: Database["public"]["Enums"]["order_status"]
          _order: string
        }
        Returns: undefined
      }
      transition_proposal: {
        Args: {
          _next: Database["public"]["Enums"]["proposal_status"]
          _proposal: string
        }
        Returns: undefined
      }
      transition_transaction: {
        Args: { _action: string; _tx: string }
        Returns: Database["public"]["Enums"]["tx_status"]
      }
      write_audit: {
        Args: {
          _action: string
          _id: string
          _meta?: Json
          _org: string
          _type: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "platform_admin" | "verification_officer"
      bonus_status: "proposed" | "reviewed" | "approved" | "rejected" | "paid"
      member_role:
        | "club_manager"
        | "financial_officer"
        | "sporting_manager"
        | "president"
        | "company_user"
        | "supplier_user"
      member_status: "active" | "suspended"
      order_status:
        | "pending"
        | "confirmed"
        | "processing"
        | "shipped"
        | "completed"
        | "cancelled"
      org_type: "club" | "company" | "supplier"
      proposal_status:
        | "submitted"
        | "under_review"
        | "negotiation"
        | "accepted"
        | "rejected"
        | "active"
        | "completed"
      tx_status:
        | "draft"
        | "submitted"
        | "approved"
        | "rejected"
        | "paid"
        | "cancelled"
      tx_type: "income" | "expense"
      verification_status:
        | "unverified"
        | "submitted"
        | "under_review"
        | "verified"
        | "rejected"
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
      app_role: ["platform_admin", "verification_officer"],
      bonus_status: ["proposed", "reviewed", "approved", "rejected", "paid"],
      member_role: [
        "club_manager",
        "financial_officer",
        "sporting_manager",
        "president",
        "company_user",
        "supplier_user",
      ],
      member_status: ["active", "suspended"],
      order_status: [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "completed",
        "cancelled",
      ],
      org_type: ["club", "company", "supplier"],
      proposal_status: [
        "submitted",
        "under_review",
        "negotiation",
        "accepted",
        "rejected",
        "active",
        "completed",
      ],
      tx_status: [
        "draft",
        "submitted",
        "approved",
        "rejected",
        "paid",
        "cancelled",
      ],
      tx_type: ["income", "expense"],
      verification_status: [
        "unverified",
        "submitted",
        "under_review",
        "verified",
        "rejected",
      ],
    },
  },
} as const
