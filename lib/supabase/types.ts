
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "card_designs": {
                  Row: {
                    "art": string,"currency": string,"description": string,"front_text": string,"is_active": boolean,"occasion": string,"palette": string,"price_cents": number,"slug": string,"sort": number,"styles": (string)[],"tier": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "art": string,"currency"?: string,"description": string,"front_text": string,"is_active"?: boolean,"occasion": string,"palette": string,"price_cents": number,"slug": string,"sort"?: number,"styles"?: (string)[],"tier": string,"title": string
                  }
                  Update: {
                    "art"?: string,"currency"?: string,"description"?: string,"front_text"?: string,"is_active"?: boolean,"occasion"?: string,"palette"?: string,"price_cents"?: number,"slug"?: string,"sort"?: number,"styles"?: (string)[],"tier"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "card_designs_occasion_fkey"
      columns: ["occasion"]
isOneToOne: false
      referencedRelation: "occasions"
      referencedColumns: ["slug"]
    }
                  ]
                },"celebrations": {
                  Row: {
                    "created_at": string,"day": number,"id": string,"kind": string,"month": number,"remind_days": (number)[],"repeats": boolean,"title": string,"user_id": string,"year": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"day": number,"id"?: string,"kind": string,"month": number,"remind_days"?: (number)[],"repeats"?: boolean,"title": string,"user_id"?: string,"year"?: number | null
                  }
                  Update: {
                    "created_at"?: string,"day"?: number,"id"?: string,"kind"?: string,"month"?: number,"remind_days"?: (number)[],"repeats"?: boolean,"title"?: string,"user_id"?: string,"year"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "celebrations_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"friendships": {
                  Row: {
                    "addressee_id": string,"created_at": string,"id": string,"requester_id": string,"responded_at": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "addressee_id": string,"created_at"?: string,"id"?: string,"requester_id": string,"responded_at"?: string | null,"status"?: string
                  }
                  Update: {
                    "addressee_id"?: string,"created_at"?: string,"id"?: string,"requester_id"?: string,"responded_at"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "friendships_addressee_id_fkey"
      columns: ["addressee_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "friendships_requester_id_fkey"
      columns: ["requester_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"gift_products": {
                  Row: {
                    "category": string,"country": string,"currency": string,"id": string,"is_active": boolean,"max_cents": number,"min_cents": number,"name": string,"provider": string,"provider_ref": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"country": string,"currency": string,"id"?: string,"is_active"?: boolean,"max_cents": number,"min_cents": number,"name": string,"provider": string,"provider_ref": string
                  }
                  Update: {
                    "category"?: string,"country"?: string,"currency"?: string,"id"?: string,"is_active"?: boolean,"max_cents"?: number,"min_cents"?: number,"name"?: string,"provider"?: string,"provider_ref"?: string
                  }
                  Relationships: [
                    
                  ]
                },"letter_contents": {
                  Row: {
                    "card_slug": string | null,"drawing": NonNullable<Json>,"font": string,"front_name": string,"ink": string,"letter_id": string,"message": string,"paper": string,"signature": string,"stickers": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "card_slug"?: string | null,"drawing"?: NonNullable<Json>,"font"?: string,"front_name"?: string,"ink"?: string,"letter_id": string,"message"?: string,"paper"?: string,"signature"?: string,"stickers"?: NonNullable<Json>
                  }
                  Update: {
                    "card_slug"?: string | null,"drawing"?: NonNullable<Json>,"font"?: string,"front_name"?: string,"ink"?: string,"letter_id"?: string,"message"?: string,"paper"?: string,"signature"?: string,"stickers"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "letter_contents_card_slug_fkey"
      columns: ["card_slug"]
isOneToOne: false
      referencedRelation: "card_designs"
      referencedColumns: ["slug"]
    },{
      foreignKeyName: "letter_contents_letter_id_fkey"
      columns: ["letter_id"]
isOneToOne: true
      referencedRelation: "letters"
      referencedColumns: ["id"]
    }
                  ]
                },"letter_gifts": {
                  Row: {
                    "amount_cents": number,"created_at": string,"fee_cents": number,"id": string,"letter_id": string,"product_id": string,"provider_ref": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"created_at"?: string,"fee_cents"?: number,"id"?: string,"letter_id": string,"product_id": string,"provider_ref"?: string | null,"status"?: string
                  }
                  Update: {
                    "amount_cents"?: number,"created_at"?: string,"fee_cents"?: number,"id"?: string,"letter_id"?: string,"product_id"?: string,"provider_ref"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "letter_gifts_letter_id_fkey"
      columns: ["letter_id"]
isOneToOne: false
      referencedRelation: "letters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "letter_gifts_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "gift_products"
      referencedColumns: ["id"]
    }
                  ]
                },"letter_media": {
                  Row: {
                    "kind": string,"letter_id": string,"path": string,"position": number
                  }
                  ComputedFields: never
                  Insert: {
                    "kind": string,"letter_id": string,"path": string,"position"?: number
                  }
                  Update: {
                    "kind"?: string,"letter_id"?: string,"path"?: string,"position"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "letter_media_letter_id_fkey"
      columns: ["letter_id"]
isOneToOne: false
      referencedRelation: "letters"
      referencedColumns: ["id"]
    }
                  ]
                },"letters": {
                  Row: {
                    "claim_token": string | null,"created_at": string,"deliver_at": string,"delivery_local": string | null,"delivery_mode": string,"delivery_zone": string,"envelope": string,"id": string,"kind": string,"occasion": string,"opened_at": string | null,"recipient_id": string | null,"recipient_name": string,"removed_at": string | null,"reply_to": string | null,"sender_id": string | null,"sender_name": string,"sent_at": string | null,"withdrawn_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "claim_token"?: string | null,"created_at"?: string,"deliver_at"?: string,"delivery_local"?: string | null,"delivery_mode": string,"delivery_zone"?: string,"envelope"?: string,"id"?: string,"kind": string,"occasion": string,"opened_at"?: string | null,"recipient_id"?: string | null,"recipient_name": string,"removed_at"?: string | null,"reply_to"?: string | null,"sender_id"?: string | null,"sender_name": string,"sent_at"?: string | null,"withdrawn_at"?: string | null
                  }
                  Update: {
                    "claim_token"?: string | null,"created_at"?: string,"deliver_at"?: string,"delivery_local"?: string | null,"delivery_mode"?: string,"delivery_zone"?: string,"envelope"?: string,"id"?: string,"kind"?: string,"occasion"?: string,"opened_at"?: string | null,"recipient_id"?: string | null,"recipient_name"?: string,"removed_at"?: string | null,"reply_to"?: string | null,"sender_id"?: string | null,"sender_name"?: string,"sent_at"?: string | null,"withdrawn_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "letters_occasion_fkey"
      columns: ["occasion"]
isOneToOne: false
      referencedRelation: "occasions"
      referencedColumns: ["slug"]
    },{
      foreignKeyName: "letters_recipient_id_fkey"
      columns: ["recipient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "letters_reply_to_fkey"
      columns: ["reply_to"]
isOneToOne: false
      referencedRelation: "letters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "letters_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"occasions": {
                  Row: {
                    "label": string,"slug": string,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "label": string,"slug": string,"sort": number
                  }
                  Update: {
                    "label"?: string,"slug"?: string,"sort"?: number
                  }
                  Relationships: [
                    
                  ]
                },"orders": {
                  Row: {
                    "amount_cents": number,"created_at": string,"currency": string,"description": string,"id": string,"letter_id": string | null,"settled_at": string | null,"status": string,"stripe_payment_id": string | null,"stripe_session_id": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"created_at"?: string,"currency"?: string,"description": string,"id"?: string,"letter_id"?: string | null,"settled_at"?: string | null,"status"?: string,"stripe_payment_id"?: string | null,"stripe_session_id"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "amount_cents"?: number,"created_at"?: string,"currency"?: string,"description"?: string,"id"?: string,"letter_id"?: string | null,"settled_at"?: string | null,"status"?: string,"stripe_payment_id"?: string | null,"stripe_session_id"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_letter_id_fkey"
      columns: ["letter_id"]
isOneToOne: false
      referencedRelation: "letters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_private": {
                  Row: {
                    "birthday": string | null,"birthday_visibility": string,"calendar_token": string,"country": string | null,"email_letters": boolean,"email_reminders": boolean,"invite_code": string,"language": string,"onboarded_at": string | null,"share_birth_year": boolean,"share_country": boolean,"timezone": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "birthday"?: string | null,"birthday_visibility"?: string,"calendar_token"?: string,"country"?: string | null,"email_letters"?: boolean,"email_reminders"?: boolean,"invite_code"?: string,"language"?: string,"onboarded_at"?: string | null,"share_birth_year"?: boolean,"share_country"?: boolean,"timezone"?: string,"user_id": string
                  }
                  Update: {
                    "birthday"?: string | null,"birthday_visibility"?: string,"calendar_token"?: string,"country"?: string | null,"email_letters"?: boolean,"email_reminders"?: boolean,"invite_code"?: string,"language"?: string,"onboarded_at"?: string | null,"share_birth_year"?: boolean,"share_country"?: boolean,"timezone"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_private_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_path": string | null,"created_at": string,"discoverable": boolean,"first_name": string,"id": string,"is_demo": boolean,"last_name": string,"username": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path"?: string | null,"created_at"?: string,"discoverable"?: boolean,"first_name": string,"id": string,"is_demo"?: boolean,"last_name"?: string,"username": string
                  }
                  Update: {
                    "avatar_path"?: string | null,"created_at"?: string,"discoverable"?: boolean,"first_name"?: string,"id"?: string,"is_demo"?: boolean,"last_name"?: string,"username"?: string
                  }
                  Relationships: [
                    
                  ]
                },"sent_notifications": {
                  Row: {
                    "key": string,"sent_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "key": string,"sent_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "key"?: string,"sent_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "sent_notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "calendar_birthdays":
{ Args: { "p_user": string }; Returns: {
              "day": number,"first_name": string,"id": string,"month": number
            }[]
                           },
"claim_letter":
{ Args: { "p_token": string }; Returns: string
                           },
"claimable_letter":
{ Args: { "p_token": string }; Returns: {
              "deliver_at": string,"envelope": string,"is_open": boolean,"occasion": string,"recipient_name": string,"sender_avatar": string,"sender_name": string
            }[]
                           },
"create_letter":
{ Args: { "p": Json }; Returns: Json
                           },
"due_letter_emails":
{ Args: Record<PropertyKey, never>; Returns: {
              "can_open": boolean,"deliver_at": string,"key": string,"letter_id": string,"occasion": string,"sender_name": string,"user_id": string
            }[]
                           },
"due_reminders":
{ Args: Record<PropertyKey, never>; Returns: {
              "days_left": number,"friend_username": string,"key": string,"kind": string,"on_date": string,"title": string,"user_id": string
            }[]
                           },
"mailbox_counts":
{ Args: Record<PropertyKey, never>; Returns: {
              "on_the_way": number,"opened": number,"ready": number,"received": number,"sealed": number,"sent": number,"sent_waiting": number,"total": number,"unopened": number
            }[]
                           },
"my_friends":
{ Args: Record<PropertyKey, never>; Returns: {
              "avatar_path": string,"birthday_day": number,"birthday_month": number,"birthday_year": number,"country": string,"first_name": string,"friendship_id": string,"id": string,"incoming": boolean,"is_demo": boolean,"last_name": string,"next_birthday": string,"status": string,"username": string
            }[]
                           },
"open_letter":
{ Args: { "p_letter": string }; Returns: undefined
                           },
"post_letter":
{ Args: { "p_letter": string }; Returns: boolean
                           },
"postbox_page":
{ Args: { "p_code"?: string,"p_username"?: string }; Returns: {
              "avatar_path": string,"first_name": string,"id": string,"is_demo": boolean,"relation": string,"username": string
            }[]
                           },
"prepare_account_deletion":
{ Args: { "p_erase_sent": boolean,"p_user": string }; Returns: string[]
                           },
"remove_friend":
{ Args: { "p_friendship": string }; Returns: undefined
                           },
"remove_letter":
{ Args: { "p_letter": string }; Returns: undefined
                           },
"request_friend":
{ Args: { "p_code"?: string,"p_username"?: string }; Returns: string
                           },
"respond_to_friend":
{ Args: { "p_accept": boolean,"p_friendship": string }; Returns: undefined
                           },
"search_people":
{ Args: { "q": string }; Returns: {
              "avatar_path": string,"first_name": string,"id": string,"is_demo": boolean,"last_name": string,"relation": string,"username": string
            }[]
                           },
"sweep_unsent":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"username_available":
{ Args: { "p_username": string }; Returns: boolean
                           },
"withdraw_letter":
{ Args: { "p_letter": string }; Returns: string[]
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
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
