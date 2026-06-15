export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      courses: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          image_url: string | null
          is_published: boolean | null
          name: string
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_published?: boolean | null
          name: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_published?: boolean | null
          name?: string
        }
        Relationships: []
      }
      lesson_practice: {
        Row: {
          ideal_rep_count: number | null
          lesson_id: string
          practice_id: string
        }
        Insert: {
          ideal_rep_count?: number | null
          lesson_id: string
          practice_id: string
        }
        Update: {
          ideal_rep_count?: number | null
          lesson_id?: string
          practice_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_practice_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_practice_practice_id_fkey"
            columns: ["practice_id"]
            isOneToOne: false
            referencedRelation: "practice_options"
            referencedColumns: ["id"]
          },
        ]
      }
      lessons: {
        Row: {
          created_at: string | null
          id: string
          lesson_type: string | null
          name: string
          order: number
          seed_hash: string | null
          topic_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          lesson_type?: string | null
          name: string
          order: number
          seed_hash?: string | null
          topic_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          lesson_type?: string | null
          name?: string
          order?: number
          seed_hash?: string | null
          topic_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lessons_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      practice_options: {
        Row: {
          created_at: string | null
          description: string | null
          examples: string[] | null
          guidance: string | null
          id: string
          is_published: boolean | null
          tips: string[] | null
          title: string
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          examples?: string[] | null
          guidance?: string | null
          id?: string
          is_published?: boolean | null
          tips?: string[] | null
          title: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          examples?: string[] | null
          guidance?: string | null
          id?: string
          is_published?: boolean | null
          tips?: string[] | null
          title?: string
        }
        Relationships: []
      }
      screen_feedback: {
        Row: {
          category: string
          comment: string | null
          course_id: string
          created_at: string
          id: string
          lesson_id: string
          screen_id: string
          screen_order: number
          user_id: string
        }
        Insert: {
          category: string
          comment?: string | null
          course_id: string
          created_at?: string
          id?: string
          lesson_id: string
          screen_id: string
          screen_order: number
          user_id: string
        }
        Update: {
          category?: string
          comment?: string | null
          course_id?: string
          created_at?: string
          id?: string
          lesson_id?: string
          screen_id?: string
          screen_order?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "screen_feedback_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "screen_feedback_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "screens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "screen_feedback_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      screens: {
        Row: {
          content: Json
          created_at: string | null
          id: string
          lesson_id: string | null
          screen_order: number
          screen_type: string | null
          updated_at: string | null
        }
        Insert: {
          content: Json
          created_at?: string | null
          id?: string
          lesson_id?: string | null
          screen_order: number
          screen_type?: string | null
          updated_at?: string | null
        }
        Update: {
          content?: Json
          created_at?: string | null
          id?: string
          lesson_id?: string | null
          screen_order?: number
          screen_type?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "screens_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      sections: {
        Row: {
          course_id: string | null
          created_at: string | null
          description: string | null
          id: string
          name: string
          section_order: number
        }
        Insert: {
          course_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          section_order: number
        }
        Update: {
          course_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          section_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "sections_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      topics: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          name: string
          order: number
          section_id: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          order: number
          section_id?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          order?: number
          section_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "topics_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["id"]
          },
        ]
      }
      user_activities: {
        Row: {
          activity_type: string
          created_at: string | null
          id: string
          metadata: Json | null
          reference_id: string | null
          user_id: string | null
        }
        Insert: {
          activity_type: string
          created_at?: string | null
          id?: string
          metadata?: Json | null
          reference_id?: string | null
          user_id?: string | null
        }
        Update: {
          activity_type?: string
          created_at?: string | null
          id?: string
          metadata?: Json | null
          reference_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_activities_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_course_progress: {
        Row: {
          completed_at: string | null
          course_id: string
          current_lesson_id: string | null
          current_section_id: string | null
          current_topic_id: string | null
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          course_id: string
          current_lesson_id?: string | null
          current_section_id?: string | null
          current_topic_id?: string | null
          user_id: string
        }
        Update: {
          completed_at?: string | null
          course_id?: string
          current_lesson_id?: string | null
          current_section_id?: string | null
          current_topic_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_course_progress_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_course_progress_current_lesson_id_fkey"
            columns: ["current_lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_course_progress_current_section_id_fkey"
            columns: ["current_section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_course_progress_current_topic_id_fkey"
            columns: ["current_topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_course_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_exercise_mistakes: {
        Row: {
          attempted_at: string
          created_at: string
          id: string
          is_last_correct: boolean | null
          lesson_id: string
          rep_count: number
          screen_id: string | null
          selected_answer: Json | null
          user_id: string | null
        }
        Insert: {
          attempted_at?: string
          created_at?: string
          id?: string
          is_last_correct?: boolean | null
          lesson_id: string
          rep_count?: number
          screen_id?: string | null
          selected_answer?: Json | null
          user_id?: string | null
        }
        Update: {
          attempted_at?: string
          created_at?: string
          id?: string
          is_last_correct?: boolean | null
          lesson_id?: string
          rep_count?: number
          screen_id?: string | null
          selected_answer?: Json | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_exercise_mistakes_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_exercise_mistakes_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "screens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_exercise_mistakes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_lesson_progress: {
        Row: {
          completed_at: string | null
          is_completed: boolean | null
          lesson_id: string
          time_spent_seconds: number | null
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          is_completed?: boolean | null
          lesson_id: string
          time_spent_seconds?: number | null
          user_id: string
        }
        Update: {
          completed_at?: string | null
          is_completed?: boolean | null
          lesson_id?: string
          time_spent_seconds?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_lesson_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_practice: {
        Row: {
          current_selected_at: string | null
          first_selected_at: string | null
          is_active: boolean | null
          pending_ideal: number | null
          practice_id: string
          session_practice: number | null
          times_completed: number | null
          times_selected: number | null
          today_date: string | null
          today_practice: number | null
          total_practice: number | null
          user_id: string
        }
        Insert: {
          current_selected_at?: string | null
          first_selected_at?: string | null
          is_active?: boolean | null
          pending_ideal?: number | null
          practice_id: string
          session_practice?: number | null
          times_completed?: number | null
          times_selected?: number | null
          today_date?: string | null
          today_practice?: number | null
          total_practice?: number | null
          user_id: string
        }
        Update: {
          current_selected_at?: string | null
          first_selected_at?: string | null
          is_active?: boolean | null
          pending_ideal?: number | null
          practice_id?: string
          session_practice?: number | null
          times_completed?: number | null
          times_selected?: number | null
          today_date?: string | null
          today_practice?: number | null
          total_practice?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_practice_practice_id_fkey"
            columns: ["practice_id"]
            isOneToOne: false
            referencedRelation: "practice_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_practice_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_streaks: {
        Row: {
          active_days: number
          current_streak: number | null
          last_activity_date: string | null
          longest_streak: number | null
          milestone_celebrated: number | null
          user_id: string
        }
        Insert: {
          active_days?: number
          current_streak?: number | null
          last_activity_date?: string | null
          longest_streak?: number | null
          milestone_celebrated?: number | null
          user_id: string
        }
        Update: {
          active_days?: number
          current_streak?: number | null
          last_activity_date?: string | null
          longest_streak?: number | null
          milestone_celebrated?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_streaks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          auth_provider: string | null
          can_report: boolean
          created_at: string | null
          display_name: string | null
          email: string | null
          id: string
          last_login_at: string | null
          last_notification_at: string | null
          notification_time: string | null
          notification_types: string[] | null
          notifications_enabled: boolean | null
          onboarding_completed: boolean | null
          timezone: string | null
        }
        Insert: {
          auth_provider?: string | null
          can_report?: boolean
          created_at?: string | null
          display_name?: string | null
          email?: string | null
          id: string
          last_login_at?: string | null
          last_notification_at?: string | null
          notification_time?: string | null
          notification_types?: string[] | null
          notifications_enabled?: boolean | null
          onboarding_completed?: boolean | null
          timezone?: string | null
        }
        Update: {
          auth_provider?: string | null
          can_report?: boolean
          created_at?: string | null
          display_name?: string | null
          email?: string | null
          id?: string
          last_login_at?: string | null
          last_notification_at?: string | null
          notification_time?: string | null
          notification_types?: string[] | null
          notifications_enabled?: boolean | null
          onboarding_completed?: boolean | null
          timezone?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      complete_lesson: {
        Args: { p_lesson_id: string; p_local_date: string; p_user_id: string }
        Returns: undefined
      }
      complete_practice_session: {
        Args: { p_practice_id: string; p_user_id: string }
        Returns: undefined
      }
      get_next_lesson_id: { Args: { p_lesson_id: string }; Returns: string }
      mark_practice_completed: {
        Args: { p_local_date: string; p_practice_id: string; p_user_id: string }
        Returns: undefined
      }
      record_user_active_day: {
        Args: { p_date: string; p_user_id: string }
        Returns: undefined
      }
      select_practice: {
        Args: { p_practice_id: string; p_user_id: string }
        Returns: undefined
      }
      update_last_login: { Args: { p_user_id: string }; Returns: undefined }
    }
    Enums: {
      [_ in never]: never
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const

