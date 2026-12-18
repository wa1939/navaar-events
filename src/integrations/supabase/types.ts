// Supabase generated types. Regenerate after schema changes with:
//   npx supabase gen types typescript --project-id <ref> > src/integrations/supabase/types.ts
// (tables added in 20260601000000_platform_settings.sql are included below)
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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      attendance_log: {
        Row: {
          checked_in_at: string
          checked_in_by: string | null
          id: string
          notes: string | null
          schedule_item_id: string
          user_id: string
        }
        Insert: {
          checked_in_at?: string
          checked_in_by?: string | null
          id?: string
          notes?: string | null
          schedule_item_id: string
          user_id: string
        }
        Update: {
          checked_in_at?: string
          checked_in_by?: string | null
          id?: string
          notes?: string | null
          schedule_item_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_log_schedule_item_id_fkey"
            columns: ["schedule_item_id"]
            isOneToOne: false
            referencedRelation: "schedule_items"
            referencedColumns: ["id"]
          },
        ]
      }
      dress_code: {
        Row: {
          applies_to_categories: string[]
          applies_to_days: number[]
          id: string
          is_enabled: boolean
          text_ar: string
          text_en: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          applies_to_categories?: string[]
          applies_to_days?: number[]
          id?: string
          is_enabled?: boolean
          text_ar?: string
          text_en?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          applies_to_categories?: string[]
          applies_to_days?: number[]
          id?: string
          is_enabled?: boolean
          text_ar?: string
          text_en?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      flight_tickets: {
        Row: {
          created_at: string
          destination: string | null
          direction: string
          file_name: string | null
          flight_date: string | null
          flight_time: string | null
          id: string
          matched_name: string | null
          origin: string | null
          storage_path: string
          updated_at: string
          uploaded_by: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          destination?: string | null
          direction: string
          file_name?: string | null
          flight_date?: string | null
          flight_time?: string | null
          id?: string
          matched_name?: string | null
          origin?: string | null
          storage_path: string
          updated_at?: string
          uploaded_by?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          destination?: string | null
          direction?: string
          file_name?: string | null
          flight_date?: string | null
          flight_time?: string | null
          id?: string
          matched_name?: string | null
          origin?: string | null
          storage_path?: string
          updated_at?: string
          uploaded_by?: string | null
          user_id?: string
        }
        Relationships: []
      }
      guest_activity_status: {
        Row: {
          id: string
          schedule_item_id: string
          status: Database["public"]["Enums"]["activity_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          id?: string
          schedule_item_id: string
          status: Database["public"]["Enums"]["activity_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          id?: string
          schedule_item_id?: string
          status?: Database["public"]["Enums"]["activity_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "guest_activity_status_schedule_item_id_fkey"
            columns: ["schedule_item_id"]
            isOneToOne: false
            referencedRelation: "schedule_items"
            referencedColumns: ["id"]
          },
        ]
      }
      group_hours: {
        Row: {
          created_at: string
          icon: string
          id: string
          is_active: boolean
          name_ar: string
          name_en: string
          sort_order: number
          time_ar: string
          time_en: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          icon?: string
          id?: string
          is_active?: boolean
          name_ar: string
          name_en: string
          sort_order?: number
          time_ar: string
          time_en: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          icon?: string
          id?: string
          is_active?: boolean
          name_ar?: string
          name_en?: string
          sort_order?: number
          time_ar?: string
          time_en?: string
          updated_at?: string
        }
        Relationships: []
      }
      notification_reads: {
        Row: {
          id: string
          notification_id: string
          read_at: string
          user_id: string
        }
        Insert: {
          id?: string
          notification_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          id?: string
          notification_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_reads_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body_ar: string | null
          body_en: string | null
          created_at: string
          id: string
          priority: string
          sent_by: string | null
          title_ar: string
          title_en: string
          type: string
        }
        Insert: {
          body_ar?: string | null
          body_en?: string | null
          created_at?: string
          id?: string
          priority?: string
          sent_by?: string | null
          title_ar: string
          title_en: string
          type?: string
        }
        Update: {
          body_ar?: string | null
          body_en?: string | null
          created_at?: string
          id?: string
          priority?: string
          sent_by?: string | null
          title_ar?: string
          title_en?: string
          type?: string
        }
        Relationships: []
      }
      event_settings: {
        Row: {
          days: number
          id: number
          name_ar: string
          name_en: string
          weather_label: string | null
          weather_lat: number | null
          weather_lon: number | null
          venue_name_ar: string | null
          venue_name_en: string | null
          rating_opens_at: string | null
          sso_allowed_domains: string[]
          start_date: string
          timezone: string
          updated_at: string
        }
        Insert: {
          days?: number
          id?: number
          name_ar?: string
          name_en?: string
          weather_label?: string | null
          weather_lat?: number | null
          weather_lon?: number | null
          venue_name_ar?: string | null
          venue_name_en?: string | null
          rating_opens_at?: string | null
          sso_allowed_domains?: string[]
          start_date?: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          days?: number
          id?: number
          name_ar?: string
          name_en?: string
          weather_label?: string | null
          weather_lat?: number | null
          weather_lon?: number | null
          venue_name_ar?: string | null
          venue_name_en?: string | null
          rating_opens_at?: string | null
          sso_allowed_domains?: string[]
          start_date?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      support_contacts: {
        Row: {
          created_at: string
          email: string
          id: string
          is_active: boolean
          name_ar: string | null
          name_en: string | null
          phone: string | null
          role_ar: string | null
          role_en: string | null
          sort_order: number
          teams: boolean
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          is_active?: boolean
          name_ar?: string | null
          name_en?: string | null
          phone?: string | null
          role_ar?: string | null
          role_en?: string | null
          sort_order?: number
          teams?: boolean
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          is_active?: boolean
          name_ar?: string | null
          name_en?: string | null
          phone?: string | null
          role_ar?: string | null
          role_en?: string | null
          sort_order?: number
          teams?: boolean
        }
        Relationships: []
      }
      profiles: {
        Row: {
          activated_at: string | null
          auth_provider: string | null
          avatar_url: string | null
          created_at: string
          email: string
          flight_group: string | null
          full_name_ar: string | null
          full_name_en: string | null
          id: string
          invited_at: string | null
          kunya: string | null
          phone: string | null
          room_zone: string | null
          room_number: string | null
          updated_at: string
        }
        Insert: {
          activated_at?: string | null
          auth_provider?: string | null
          avatar_url?: string | null
          created_at?: string
          email: string
          flight_group?: string | null
          full_name_ar?: string | null
          full_name_en?: string | null
          id: string
          invited_at?: string | null
          kunya?: string | null
          phone?: string | null
          room_zone?: string | null
          room_number?: string | null
          updated_at?: string
        }
        Update: {
          activated_at?: string | null
          auth_provider?: string | null
          avatar_url?: string | null
          created_at?: string
          email?: string
          flight_group?: string | null
          full_name_ar?: string | null
          full_name_en?: string | null
          id?: string
          invited_at?: string | null
          kunya?: string | null
          phone?: string | null
          room_zone?: string | null
          room_number?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth_key: string
          created_at: string
          endpoint: string
          id: string
          last_used_at: string
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          auth_key: string
          created_at?: string
          endpoint: string
          id?: string
          last_used_at?: string
          p256dh: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth_key?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_used_at?: string
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      ratings: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          stars: number
          target_id: string | null
          target_type: Database["public"]["Enums"]["rating_target_type"]
          updated_at: string
          user_id: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          stars: number
          target_id?: string | null
          target_type: Database["public"]["Enums"]["rating_target_type"]
          updated_at?: string
          user_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          stars?: number
          target_id?: string | null
          target_type?: Database["public"]["Enums"]["rating_target_type"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reminder_log: {
        Row: {
          id: string
          kind: string
          schedule_item_id: string
          sent_at: string
          user_id: string
        }
        Insert: {
          id?: string
          kind?: string
          schedule_item_id: string
          sent_at?: string
          user_id: string
        }
        Update: {
          id?: string
          kind?: string
          schedule_item_id?: string
          sent_at?: string
          user_id?: string
        }
        Relationships: []
      }
      restaurant_reservations: {
        Row: {
          created_at: string
          day_num: number
          id: string
          meal: string
          restaurant_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          day_num: number
          id?: string
          meal?: string
          restaurant_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          day_num?: number
          id?: string
          meal?: string
          restaurant_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_reservations_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurants: {
        Row: {
          capacity: number
          created_at: string
          cuisine_ar: string | null
          cuisine_en: string | null
          zone: string | null
          highlights_ar: string | null
          highlights_en: string | null
          id: string
          is_active: boolean
          is_exclusive: boolean
          menu_url: string | null
          name_ar: string
          name_en: string
          nightly_quota: number
          price_range: string | null
          requires_booking: boolean
          slug: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          capacity?: number
          created_at?: string
          cuisine_ar?: string | null
          cuisine_en?: string | null
          zone?: string | null
          highlights_ar?: string | null
          highlights_en?: string | null
          id?: string
          is_active?: boolean
          is_exclusive?: boolean
          menu_url?: string | null
          name_ar: string
          name_en: string
          nightly_quota?: number
          price_range?: string | null
          requires_booking?: boolean
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          capacity?: number
          created_at?: string
          cuisine_ar?: string | null
          cuisine_en?: string | null
          zone?: string | null
          highlights_ar?: string | null
          highlights_en?: string | null
          id?: string
          is_active?: boolean
          is_exclusive?: boolean
          menu_url?: string | null
          name_ar?: string
          name_en?: string
          nightly_quota?: number
          price_range?: string | null
          requires_booking?: boolean
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      room_inventory: {
        Row: {
          assigned_at: string | null
          assigned_to: string | null
          block_reason: string | null
          space_type: string | null
          created_at: string
          zone: string
          id: string
          is_assigned: boolean
          is_blocked: boolean
          location: string | null
          room_number: string
          side: string | null
        }
        Insert: {
          assigned_at?: string | null
          assigned_to?: string | null
          block_reason?: string | null
          space_type?: string | null
          created_at?: string
          zone: string
          id?: string
          is_assigned?: boolean
          is_blocked?: boolean
          location?: string | null
          room_number: string
          side?: string | null
        }
        Update: {
          assigned_at?: string | null
          assigned_to?: string | null
          block_reason?: string | null
          space_type?: string | null
          created_at?: string
          zone?: string
          id?: string
          is_assigned?: boolean
          is_blocked?: boolean
          location?: string | null
          room_number?: string
          side?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "room_inventory_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "room_inventory_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_items: {
        Row: {
          agenda_class: Database["public"]["Enums"]["agenda_class"]
          category: string | null
          created_at: string
          credit_eligible: boolean | null
          day_num: number
          zone: string | null
          desc_ar: string | null
          desc_en: string | null
          dont_miss: boolean | null
          end_time: string | null
          id: string
          is_active: boolean | null
          is_editable: boolean | null
          is_organizer_reserved: boolean | null
          is_mandatory: boolean | null
          is_paid: boolean | null
          group_only: boolean
          location: string | null
          max_capacity: number | null
          registered_count: number | null
          sort_order: number | null
          tab: Database["public"]["Enums"]["schedule_tab"]
          time: string
          title_ar: string
          title_en: string
          updated_at: string
        }
        Insert: {
          agenda_class?: Database["public"]["Enums"]["agenda_class"]
          category?: string | null
          created_at?: string
          credit_eligible?: boolean | null
          day_num: number
          zone?: string | null
          desc_ar?: string | null
          desc_en?: string | null
          dont_miss?: boolean | null
          end_time?: string | null
          id?: string
          is_active?: boolean | null
          is_editable?: boolean | null
          is_organizer_reserved?: boolean | null
          is_mandatory?: boolean | null
          is_paid?: boolean | null
          group_only?: boolean
          location?: string | null
          max_capacity?: number | null
          registered_count?: number | null
          sort_order?: number | null
          tab?: Database["public"]["Enums"]["schedule_tab"]
          time: string
          title_ar: string
          title_en: string
          updated_at?: string
        }
        Update: {
          agenda_class?: Database["public"]["Enums"]["agenda_class"]
          category?: string | null
          created_at?: string
          credit_eligible?: boolean | null
          day_num?: number
          zone?: string | null
          desc_ar?: string | null
          desc_en?: string | null
          dont_miss?: boolean | null
          end_time?: string | null
          id?: string
          is_active?: boolean | null
          is_editable?: boolean | null
          is_organizer_reserved?: boolean | null
          is_mandatory?: boolean | null
          is_paid?: boolean | null
          group_only?: boolean
          location?: string | null
          max_capacity?: number | null
          registered_count?: number | null
          sort_order?: number | null
          tab?: Database["public"]["Enums"]["schedule_tab"]
          time?: string
          title_ar?: string
          title_en?: string
          updated_at?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      tournament_matches: {
        Row: {
          created_at: string
          id: string
          match_order: number
          participant_a_id: string | null
          participant_a_type: string
          participant_b_id: string | null
          round: number
          scheduled_time: string | null
          score_a: string | null
          score_b: string | null
          status: string
          tournament_id: string
          winner_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          match_order?: number
          participant_a_id?: string | null
          participant_a_type?: string
          participant_b_id?: string | null
          round?: number
          scheduled_time?: string | null
          score_a?: string | null
          score_b?: string | null
          status?: string
          tournament_id: string
          winner_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          match_order?: number
          participant_a_id?: string | null
          participant_a_type?: string
          participant_b_id?: string | null
          round?: number
          scheduled_time?: string | null
          score_a?: string | null
          score_b?: string | null
          status?: string
          tournament_id?: string
          winner_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tournament_matches_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_participants: {
        Row: {
          id: string
          is_free_agent: boolean
          registered_at: string
          team_id: string | null
          tournament_id: string
          user_id: string
        }
        Insert: {
          id?: string
          is_free_agent?: boolean
          registered_at?: string
          team_id?: string | null
          tournament_id: string
          user_id: string
        }
        Update: {
          id?: string
          is_free_agent?: boolean
          registered_at?: string
          team_id?: string | null
          tournament_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_participants_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "tournament_teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_participants_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_registrations: {
        Row: {
          id: string
          registered_at: string
          schedule_item_id: string
          user_id: string
        }
        Insert: {
          id?: string
          registered_at?: string
          schedule_item_id: string
          user_id: string
        }
        Update: {
          id?: string
          registered_at?: string
          schedule_item_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_registrations_schedule_item_id_fkey"
            columns: ["schedule_item_id"]
            isOneToOne: false
            referencedRelation: "schedule_items"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_results: {
        Row: {
          created_at: string
          id: string
          participant_id: string | null
          participant_type: string
          placement: number
          score: string | null
          tournament_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          participant_id?: string | null
          participant_type?: string
          placement: number
          score?: string | null
          tournament_id: string
        }
        Update: {
          created_at?: string
          id?: string
          participant_id?: string | null
          participant_type?: string
          placement?: number
          score?: string | null
          tournament_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_results_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_teams: {
        Row: {
          created_at: string
          id: string
          name: string
          tournament_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          tournament_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          tournament_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_teams_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournaments: {
        Row: {
          allow_free_agent: boolean
          created_at: string
          format: Database["public"]["Enums"]["tournament_format"]
          id: string
          max_teams: number | null
          registration_deadline: string | null
          registration_open: boolean
          schedule_item_id: string | null
          status: Database["public"]["Enums"]["tournament_status"]
          team_size: number | null
        }
        Insert: {
          allow_free_agent?: boolean
          created_at?: string
          format?: Database["public"]["Enums"]["tournament_format"]
          id?: string
          max_teams?: number | null
          registration_deadline?: string | null
          registration_open?: boolean
          schedule_item_id?: string | null
          status?: Database["public"]["Enums"]["tournament_status"]
          team_size?: number | null
        }
        Update: {
          allow_free_agent?: boolean
          created_at?: string
          format?: Database["public"]["Enums"]["tournament_format"]
          id?: string
          max_teams?: number | null
          registration_deadline?: string | null
          registration_open?: boolean
          schedule_item_id?: string | null
          status?: Database["public"]["Enums"]["tournament_status"]
          team_size?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "tournaments_schedule_item_id_fkey"
            columns: ["schedule_item_id"]
            isOneToOne: false
            referencedRelation: "schedule_items"
            referencedColumns: ["id"]
          },
        ]
      }
      event_photos: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          storage_path: string
          user_id: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          storage_path: string
          user_id: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          storage_path?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
    }
    Views: {
      profiles_public: {
        Row: {
          avatar_url: string | null
          full_name_ar: string | null
          full_name_en: string | null
          id: string | null
        }
        Insert: {
          avatar_url?: string | null
          full_name_ar?: string | null
          full_name_en?: string | null
          id?: string | null
        }
        Update: {
          avatar_url?: string | null
          full_name_ar?: string | null
          full_name_en?: string | null
          id?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      _next_pow2: { Args: { n: number }; Returns: number }
      add_latecomers_to_bracket: {
        Args: { p_tournament_id: string }
        Returns: number
      }
      assign_free_agents_to_teams: {
        Args: { p_tournament_id: string }
        Returns: undefined
      }
      assign_random_room: {
        Args: { p_user_id: string }
        Returns: {
          space_type: string
          zone: string
          location: string
          room_number: string
          side: string
        }[]
      }
      create_team_with_members: {
        Args: {
          p_member_ids: string[]
          p_team_name: string
          p_tournament_id: string
        }
        Returns: string
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      generate_full_bracket: {
        Args: { p_tournament_id: string }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
    }
    Enums: {
      activity_status: "going" | "interested" | "planning" | "resting"
      agenda_class: "mandatory" | "reserved" | "optional" | "break"
      app_role: "admin" | "guest"
      rating_target_type:
        | "schedule_item"
        | "restaurant"
        | "tournament"
        | "flight_outbound"
        | "flight_return"
        | "transfer_to_venue"
        | "transfer_to_airport"
        | "overall"
      schedule_tab: "venue" | "tournaments" | "program"
      tournament_format: "solo" | "team" | "1v1" | "fitness"
      tournament_status: "upcoming" | "in_progress" | "completed"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      activity_status: ["going", "interested", "planning", "resting"],
      agenda_class: ["mandatory", "reserved", "optional", "break"],
      app_role: ["admin", "guest"],
      rating_target_type: [
        "schedule_item",
        "restaurant",
        "tournament",
        "flight_outbound",
        "flight_return",
        "transfer_to_venue",
        "transfer_to_airport",
        "overall",
      ],
      schedule_tab: ["venue", "tournaments", "program"],
      tournament_format: ["solo", "team", "1v1", "fitness"],
      tournament_status: ["upcoming", "in_progress", "completed"],
    },
  },
} as const
