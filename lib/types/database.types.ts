
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "audit_logs": {
                  Row: {
                    "action": string,"actor_is_service": boolean,"company_id": string | null,"created_at": string | null,"id": string,"ip_address": string | null,"new_values": Json | null,"old_values": Json | null,"record_id": string | null,"table_name": string,"user_agent": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_is_service"?: boolean,"company_id"?: string | null,"created_at"?: string | null,"id"?: string,"ip_address"?: string | null,"new_values"?: Json | null,"old_values"?: Json | null,"record_id"?: string | null,"table_name": string,"user_agent"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_is_service"?: boolean,"company_id"?: string | null,"created_at"?: string | null,"id"?: string,"ip_address"?: string | null,"new_values"?: Json | null,"old_values"?: Json | null,"record_id"?: string | null,"table_name"?: string,"user_agent"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"companies": {
                  Row: {
                    "authorised_capital": number | null,"company_type": string,"created_at": string | null,"created_by": string,"face_value_per_share": number | null,"financial_year": string | null,"id": string,"incorporation_date": string,"logo_url": string | null,"main_objects": string | null,"name": string,"paid_up_capital": number | null,"registered_address": string,"registration_number": string,"released_at": string | null,"status": Database["public"]['Enums']["company_status"] | null,"updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "authorised_capital"?: number | null,"company_type": string,"created_at"?: string | null,"created_by": string,"face_value_per_share"?: number | null,"financial_year"?: string | null,"id"?: string,"incorporation_date": string,"logo_url"?: string | null,"main_objects"?: string | null,"name": string,"paid_up_capital"?: number | null,"registered_address": string,"registration_number": string,"released_at"?: string | null,"status"?: Database["public"]['Enums']["company_status"] | null,"updated_at"?: string | null
                  }
                  Update: {
                    "authorised_capital"?: number | null,"company_type"?: string,"created_at"?: string | null,"created_by"?: string,"face_value_per_share"?: number | null,"financial_year"?: string | null,"id"?: string,"incorporation_date"?: string,"logo_url"?: string | null,"main_objects"?: string | null,"name"?: string,"paid_up_capital"?: number | null,"registered_address"?: string,"registration_number"?: string,"released_at"?: string | null,"status"?: Database["public"]['Enums']["company_status"] | null,"updated_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"company_members": {
                  Row: {
                    "company_id": string,"confirmed_at": string | null,"created_at": string,"id": string,"invited_by": string | null,"revoked_at": string | null,"role": Database["public"]['Enums']["user_role"],"status": Database["public"]['Enums']["membership_status"],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"confirmed_at"?: string | null,"created_at"?: string,"id"?: string,"invited_by"?: string | null,"revoked_at"?: string | null,"role": Database["public"]['Enums']["user_role"],"status"?: Database["public"]['Enums']["membership_status"],"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "company_id"?: string,"confirmed_at"?: string | null,"created_at"?: string,"id"?: string,"invited_by"?: string | null,"revoked_at"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"status"?: Database["public"]['Enums']["membership_status"],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "company_members_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "company_members_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "company_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"director_profiles": {
                  Row: {
                    "appointment_date": string,"company_id": string | null,"created_at": string | null,"designation": string,"id": string,"nid_number_encrypted": string | null,"passport_number_encrypted": string | null,"photo_url": string | null,"resignation_date": string | null,"share_count": number | null,"share_percentage": number | null,"status": Database["public"]['Enums']["director_status"] | null,"updated_at": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "appointment_date": string,"company_id"?: string | null,"created_at"?: string | null,"designation": string,"id"?: string,"nid_number_encrypted"?: string | null,"passport_number_encrypted"?: string | null,"photo_url"?: string | null,"resignation_date"?: string | null,"share_count"?: number | null,"share_percentage"?: number | null,"status"?: Database["public"]['Enums']["director_status"] | null,"updated_at"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "appointment_date"?: string,"company_id"?: string | null,"created_at"?: string | null,"designation"?: string,"id"?: string,"nid_number_encrypted"?: string | null,"passport_number_encrypted"?: string | null,"photo_url"?: string | null,"resignation_date"?: string | null,"share_count"?: number | null,"share_percentage"?: number | null,"status"?: Database["public"]['Enums']["director_status"] | null,"updated_at"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "director_profiles_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "director_profiles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"director_visibility_settings": {
                  Row: {
                    "company_id": string | null,"director_id": string | null,"field_name": string,"id": string,"is_visible": boolean | null,"updated_at": string | null,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id"?: string | null,"director_id"?: string | null,"field_name": string,"id"?: string,"is_visible"?: boolean | null,"updated_at"?: string | null,"updated_by"?: string | null
                  }
                  Update: {
                    "company_id"?: string | null,"director_id"?: string | null,"field_name"?: string,"id"?: string,"is_visible"?: boolean | null,"updated_at"?: string | null,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "director_visibility_settings_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "director_visibility_settings_director_id_fkey"
      columns: ["director_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "director_visibility_settings_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"documents": {
                  Row: {
                    "application_id": string | null,"company_id": string | null,"created_at": string | null,"document_type": Database["public"]['Enums']["document_type"],"extraction_status": Database["public"]['Enums']["extraction_status"] | null,"file_name": string,"file_path": string,"file_size": number,"id": string,"mime_type": string,"sha256": string | null,"uploaded_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "application_id"?: string | null,"company_id"?: string | null,"created_at"?: string | null,"document_type": Database["public"]['Enums']["document_type"],"extraction_status"?: Database["public"]['Enums']["extraction_status"] | null,"file_name": string,"file_path": string,"file_size": number,"id"?: string,"mime_type": string,"sha256"?: string | null,"uploaded_by"?: string | null
                  }
                  Update: {
                    "application_id"?: string | null,"company_id"?: string | null,"created_at"?: string | null,"document_type"?: Database["public"]['Enums']["document_type"],"extraction_status"?: Database["public"]['Enums']["extraction_status"] | null,"file_name"?: string,"file_path"?: string,"file_size"?: number,"id"?: string,"mime_type"?: string,"sha256"?: string | null,"uploaded_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "documents_application_id_fkey"
      columns: ["application_id"]
isOneToOne: false
      referencedRelation: "onboarding_applications"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "documents_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "documents_uploaded_by_fkey"
      columns: ["uploaded_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"extracted_fields": {
                  Row: {
                    "confidence_score": number | null,"confirmed_at": string | null,"confirmed_by": string | null,"confirmed_value": string | null,"created_at": string | null,"document_id": string | null,"field_name": string,"field_value": string | null,"id": string,"source_page": number | null,"status": Database["public"]['Enums']["field_status"] | null
                  }
                  ComputedFields: never
                  Insert: {
                    "confidence_score"?: number | null,"confirmed_at"?: string | null,"confirmed_by"?: string | null,"confirmed_value"?: string | null,"created_at"?: string | null,"document_id"?: string | null,"field_name": string,"field_value"?: string | null,"id"?: string,"source_page"?: number | null,"status"?: Database["public"]['Enums']["field_status"] | null
                  }
                  Update: {
                    "confidence_score"?: number | null,"confirmed_at"?: string | null,"confirmed_by"?: string | null,"confirmed_value"?: string | null,"created_at"?: string | null,"document_id"?: string | null,"field_name"?: string,"field_value"?: string | null,"id"?: string,"source_page"?: number | null,"status"?: Database["public"]['Enums']["field_status"] | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "extracted_fields_confirmed_by_fkey"
      columns: ["confirmed_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "extracted_fields_document_id_fkey"
      columns: ["document_id"]
isOneToOne: false
      referencedRelation: "documents"
      referencedColumns: ["id"]
    }
                  ]
                },"field_conflicts": {
                  Row: {
                    "company_id": string | null,"created_at": string | null,"field_name": string,"id": string,"resolved_at": string | null,"resolved_by": string | null,"resolved_value": string | null,"source_1_doc_id": string | null,"source_1_value": string | null,"source_2_doc_id": string | null,"source_2_value": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id"?: string | null,"created_at"?: string | null,"field_name": string,"id"?: string,"resolved_at"?: string | null,"resolved_by"?: string | null,"resolved_value"?: string | null,"source_1_doc_id"?: string | null,"source_1_value"?: string | null,"source_2_doc_id"?: string | null,"source_2_value"?: string | null
                  }
                  Update: {
                    "company_id"?: string | null,"created_at"?: string | null,"field_name"?: string,"id"?: string,"resolved_at"?: string | null,"resolved_by"?: string | null,"resolved_value"?: string | null,"source_1_doc_id"?: string | null,"source_1_value"?: string | null,"source_2_doc_id"?: string | null,"source_2_value"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "field_conflicts_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "field_conflicts_resolved_by_fkey"
      columns: ["resolved_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "field_conflicts_source_1_doc_id_fkey"
      columns: ["source_1_doc_id"]
isOneToOne: false
      referencedRelation: "documents"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "field_conflicts_source_2_doc_id_fkey"
      columns: ["source_2_doc_id"]
isOneToOne: false
      referencedRelation: "documents"
      referencedColumns: ["id"]
    }
                  ]
                },"invitations": {
                  Row: {
                    "accepted_at": string | null,"accepted_by": string | null,"application_id": string | null,"company_id": string | null,"created_at": string | null,"email": string,"expires_at": string,"full_name": string | null,"id": string,"invited_by": string | null,"kind": Database["public"]['Enums']["invitation_kind"],"last_sent_at": string,"phone": string | null,"revoked_at": string | null,"role": Database["public"]['Enums']["user_role"],"send_count": number,"token": string | null,"token_hash": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"accepted_by"?: string | null,"application_id"?: string | null,"company_id"?: string | null,"created_at"?: string | null,"email": string,"expires_at": string,"full_name"?: string | null,"id"?: string,"invited_by"?: string | null,"kind"?: Database["public"]['Enums']["invitation_kind"],"last_sent_at"?: string,"phone"?: string | null,"revoked_at"?: string | null,"role": Database["public"]['Enums']["user_role"],"send_count"?: number,"token"?: string | null,"token_hash"?: string | null
                  }
                  Update: {
                    "accepted_at"?: string | null,"accepted_by"?: string | null,"application_id"?: string | null,"company_id"?: string | null,"created_at"?: string | null,"email"?: string,"expires_at"?: string,"full_name"?: string | null,"id"?: string,"invited_by"?: string | null,"kind"?: Database["public"]['Enums']["invitation_kind"],"last_sent_at"?: string,"phone"?: string | null,"revoked_at"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"send_count"?: number,"token"?: string | null,"token_hash"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitations_accepted_by_fkey"
      columns: ["accepted_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invitations_application_id_fkey"
      columns: ["application_id"]
isOneToOne: false
      referencedRelation: "onboarding_applications"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invitations_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invitations_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"onboarding_applications": {
                  Row: {
                    "company_id": string,"created_at": string,"id": string,"md_confirmed_at": string | null,"md_confirmed_by": string | null,"md_email": string | null,"md_full_name": string | null,"md_named_in_form_xii": boolean,"md_phone": string | null,"review_note": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"started_by": string,"started_by_role": Database["public"]['Enums']["user_role"],"state": Database["public"]['Enums']["application_state"],"submitted_at": string | null,"updated_at": string,"withdrawn_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"created_at"?: string,"id"?: string,"md_confirmed_at"?: string | null,"md_confirmed_by"?: string | null,"md_email"?: string | null,"md_full_name"?: string | null,"md_named_in_form_xii"?: boolean,"md_phone"?: string | null,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"started_by": string,"started_by_role": Database["public"]['Enums']["user_role"],"state"?: Database["public"]['Enums']["application_state"],"submitted_at"?: string | null,"updated_at"?: string,"withdrawn_at"?: string | null
                  }
                  Update: {
                    "company_id"?: string,"created_at"?: string,"id"?: string,"md_confirmed_at"?: string | null,"md_confirmed_by"?: string | null,"md_email"?: string | null,"md_full_name"?: string | null,"md_named_in_form_xii"?: boolean,"md_phone"?: string | null,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"started_by"?: string,"started_by_role"?: Database["public"]['Enums']["user_role"],"state"?: Database["public"]['Enums']["application_state"],"submitted_at"?: string | null,"updated_at"?: string,"withdrawn_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "onboarding_applications_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "onboarding_applications_md_confirmed_by_fkey"
      columns: ["md_confirmed_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "onboarding_applications_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "onboarding_applications_started_by_fkey"
      columns: ["started_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"users": {
                  Row: {
                    "account_status": Database["public"]['Enums']["account_status"] | null,"company_id": string | null,"created_at": string | null,"email": string,"full_name": string,"id": string,"is_staff": boolean,"phone": string | null,"phone_verified_at": string | null,"preferred_locale": string,"role": Database["public"]['Enums']["user_role"],"updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "account_status"?: Database["public"]['Enums']["account_status"] | null,"company_id"?: string | null,"created_at"?: string | null,"email": string,"full_name": string,"id": string,"is_staff"?: boolean,"phone"?: string | null,"phone_verified_at"?: string | null,"preferred_locale"?: string,"role": Database["public"]['Enums']["user_role"],"updated_at"?: string | null
                  }
                  Update: {
                    "account_status"?: Database["public"]['Enums']["account_status"] | null,"company_id"?: string | null,"created_at"?: string | null,"email"?: string,"full_name"?: string,"id"?: string,"is_staff"?: boolean,"phone"?: string | null,"phone_verified_at"?: string | null,"preferred_locale"?: string,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "users_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_secretary_invitation":
{ Args: { "p_email": string,"p_token_hash": string,"p_user_id": string }; Returns: {
              "application_id": string,"company_id": string
            }[]
                           },
"confirm_md":
{ Args: { "p_email": string,"p_token_hash": string,"p_user_id": string }; Returns: {
              "application_id": string,"company_id": string
            }[]
                           },
"decline_md":
{ Args: { "p_note": string,"p_token_hash": string,"p_user_id": string }; Returns: {
              "application_id": string,"company_id": string
            }[]
                           },
"start_onboarding":
{ Args: { "p_company_type": string,"p_incorporation_date": string,"p_name": string,"p_registered_address": string,"p_registration_number": string,"p_role": Database["public"]['Enums']["user_role"],"p_user_id": string }; Returns: {
              "application_id": string,"company_id": string
            }[]
                           }
          }
          Enums: {
            "account_status": "pending"|"active"|"suspended","application_state": "draft"|"awaiting_md_confirmation"|"under_review"|"changes_requested"|"approved"|"rejected"|"withdrawn","company_status": "draft"|"live"|"suspended","director_status": "current"|"former","document_type": "moa"|"aoa"|"form_xii"|"schedule_x"|"other"|"board_resolution"|"certificate_of_incorporation"|"moa_aoa"|"nid_front"|"nid_back","extraction_status": "pending"|"processing"|"completed"|"failed","field_status": "matched"|"conflict"|"needs_confirmation","invitation_kind": "secretary_invite"|"md_confirmation","membership_status": "claimed"|"confirmed"|"revoked","user_role": "md"|"secretary"|"director"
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
            "account_status": ["pending", "active", "suspended"],"application_state": ["draft", "awaiting_md_confirmation", "under_review", "changes_requested", "approved", "rejected", "withdrawn"],"company_status": ["draft", "live", "suspended"],"director_status": ["current", "former"],"document_type": ["moa", "aoa", "form_xii", "schedule_x", "other", "board_resolution", "certificate_of_incorporation", "moa_aoa", "nid_front", "nid_back"],"extraction_status": ["pending", "processing", "completed", "failed"],"field_status": ["matched", "conflict", "needs_confirmation"],"invitation_kind": ["secretary_invite", "md_confirmation"],"membership_status": ["claimed", "confirmed", "revoked"],"user_role": ["md", "secretary", "director"]
          }
        }
} as const
