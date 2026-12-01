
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
            "ai_consent": {
                  Row: {
                    "agreed_at": string,"notice_version": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "agreed_at"?: string,"notice_version": number,"user_id"?: string
                  }
                  Update: {
                    "agreed_at"?: string,"notice_version"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_consent_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"archived_assignment": {
                  Row: {
                    "course_id": string,"created_at": string,"description": string,"due_at": string,"id": string,"title": string,"visibility": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"created_at": string,"description": string,"due_at": string,"id": string,"title": string,"visibility": string
                  }
                  Update: {
                    "course_id"?: string,"created_at"?: string,"description"?: string,"due_at"?: string,"id"?: string,"title"?: string,"visibility"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "archived_assignment_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "archived_course"
      referencedColumns: ["id"]
    }
                  ]
                },"archived_assignment_file": {
                  Row: {
                    "assignment_id": string,"created_at": string,"id": string,"name": string,"size": number,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assignment_id": string,"created_at": string,"id": string,"name": string,"size": number,"storage_path": string
                  }
                  Update: {
                    "assignment_id"?: string,"created_at"?: string,"id"?: string,"name"?: string,"size"?: number,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "archived_assignment_file_assignment_id_fkey"
      columns: ["assignment_id"]
isOneToOne: false
      referencedRelation: "archived_assignment"
      referencedColumns: ["id"]
    }
                  ]
                },"archived_course": {
                  Row: {
                    "archived_at": string,"id": string,"name": string,"professor_id": string,"professor_name": string,"section": string,"semester": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string,"id": string,"name": string,"professor_id": string,"professor_name": string,"section": string,"semester": string
                  }
                  Update: {
                    "archived_at"?: string,"id"?: string,"name"?: string,"professor_id"?: string,"professor_name"?: string,"section"?: string,"semester"?: string
                  }
                  Relationships: [
                    
                  ]
                },"archived_first_check": {
                  Row: {
                    "checked_at": string,"criteria": NonNullable<Json>,"criteria_version": number,"opinions": NonNullable<Json>,"status": string,"submission_id": string,"submitted_at": string,"suspicious": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "checked_at": string,"criteria": NonNullable<Json>,"criteria_version": number,"opinions": NonNullable<Json>,"status": string,"submission_id": string,"submitted_at": string,"suspicious": boolean
                  }
                  Update: {
                    "checked_at"?: string,"criteria"?: NonNullable<Json>,"criteria_version"?: number,"opinions"?: NonNullable<Json>,"status"?: string,"submission_id"?: string,"submitted_at"?: string,"suspicious"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "archived_first_check_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: true
      referencedRelation: "archived_submission"
      referencedColumns: ["id"]
    }
                  ]
                },"archived_grading_criterion": {
                  Row: {
                    "assignment_id": string,"description": string,"id": string,"name": string,"points": number,"position": number
                  }
                  ComputedFields: never
                  Insert: {
                    "assignment_id": string,"description": string,"id": string,"name": string,"points": number,"position": number
                  }
                  Update: {
                    "assignment_id"?: string,"description"?: string,"id"?: string,"name"?: string,"points"?: number,"position"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "archived_grading_criterion_assignment_id_fkey"
      columns: ["assignment_id"]
isOneToOne: false
      referencedRelation: "archived_assignment"
      referencedColumns: ["id"]
    }
                  ]
                },"archived_review": {
                  Row: {
                    "author_id": string,"author_name": string,"body": string,"created_at": string,"id": string,"submission_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"author_name": string,"body": string,"created_at": string,"id": string,"submission_id": string
                  }
                  Update: {
                    "author_id"?: string,"author_name"?: string,"body"?: string,"created_at"?: string,"id"?: string,"submission_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "archived_review_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "archived_submission"
      referencedColumns: ["id"]
    }
                  ]
                },"archived_submission": {
                  Row: {
                    "assignment_id": string,"id": string,"student_id": string,"student_name": string,"student_number": string | null,"submitted_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assignment_id": string,"id": string,"student_id": string,"student_name": string,"student_number"?: string | null,"submitted_at": string
                  }
                  Update: {
                    "assignment_id"?: string,"id"?: string,"student_id"?: string,"student_name"?: string,"student_number"?: string | null,"submitted_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "archived_submission_assignment_id_fkey"
      columns: ["assignment_id"]
isOneToOne: false
      referencedRelation: "archived_assignment"
      referencedColumns: ["id"]
    }
                  ]
                },"archived_submission_file": {
                  Row: {
                    "id": string,"kind": string,"path": string,"size": number,"storage_path": string,"submission_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"kind": string,"path": string,"size": number,"storage_path": string,"submission_id": string
                  }
                  Update: {
                    "id"?: string,"kind"?: string,"path"?: string,"size"?: number,"storage_path"?: string,"submission_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "archived_submission_file_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "archived_submission"
      referencedColumns: ["id"]
    }
                  ]
                },"archived_submission_history": {
                  Row: {
                    "id": string,"submission_id": string,"submitted_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"submission_id": string,"submitted_at": string
                  }
                  Update: {
                    "id"?: string,"submission_id"?: string,"submitted_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "archived_submission_history_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "archived_submission"
      referencedColumns: ["id"]
    }
                  ]
                },"archived_submission_history_file": {
                  Row: {
                    "history_id": string,"id": string,"kind": string,"path": string,"size": number,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "history_id": string,"id": string,"kind": string,"path": string,"size": number,"storage_path": string
                  }
                  Update: {
                    "history_id"?: string,"id"?: string,"kind"?: string,"path"?: string,"size"?: number,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "archived_submission_history_file_history_id_fkey"
      columns: ["history_id"]
isOneToOne: false
      referencedRelation: "archived_submission_history"
      referencedColumns: ["id"]
    }
                  ]
                },"assignment": {
                  Row: {
                    "closes_at": string | null,"course_id": string,"created_at": string,"created_by": string | null,"criteria_version": number,"description": string,"due_at": string,"graded_at": string | null,"id": string,"late_due_at": string | null,"published": boolean,"team_draw_post_id": string | null,"title": string,"updated_at": string,"visibility": Database["public"]['Enums']["visibility"]
                  }
                  ComputedFields: never
                  Insert: {
                    "closes_at"?: never,"course_id": string,"created_at"?: string,"created_by"?: string | null,"criteria_version"?: number,"description"?: string,"due_at": string,"graded_at"?: string | null,"id"?: string,"late_due_at"?: string | null,"published"?: boolean,"team_draw_post_id"?: string | null,"title": string,"updated_at"?: string,"visibility"?: Database["public"]['Enums']["visibility"]
                  }
                  Update: {
                    "closes_at"?: never,"course_id"?: string,"created_at"?: string,"created_by"?: string | null,"criteria_version"?: number,"description"?: string,"due_at"?: string,"graded_at"?: string | null,"id"?: string,"late_due_at"?: string | null,"published"?: boolean,"team_draw_post_id"?: string | null,"title"?: string,"updated_at"?: string,"visibility"?: Database["public"]['Enums']["visibility"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "assignment_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "course"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assignment_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assignment_team_draw_post_id_fkey"
      columns: ["team_draw_post_id"]
isOneToOne: false
      referencedRelation: "team_draw"
      referencedColumns: ["post_id"]
    }
                  ]
                },"assignment_file": {
                  Row: {
                    "assignment_id": string,"created_at": string,"id": string,"name": string,"size": number,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assignment_id": string,"created_at"?: string,"id"?: string,"name": string,"size": number,"storage_path": string
                  }
                  Update: {
                    "assignment_id"?: string,"created_at"?: string,"id"?: string,"name"?: string,"size"?: number,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "assignment_file_assignment_id_fkey"
      columns: ["assignment_id"]
isOneToOne: false
      referencedRelation: "assignment"
      referencedColumns: ["id"]
    }
                  ]
                },"chat_alias": {
                  Row: {
                    "day": string,"number": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "day": string,"number": number,"user_id": string
                  }
                  Update: {
                    "day"?: string,"number"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "chat_alias_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"chat_message": {
                  Row: {
                    "alias": number,"author_id": string,"body": string,"created_at": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alias": number,"author_id": string,"body": string,"created_at"?: string,"id"?: string
                  }
                  Update: {
                    "alias"?: number,"author_id"?: string,"body"?: string,"created_at"?: string,"id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "chat_message_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"course": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"professor_id": string,"section": string,"semester": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"professor_id"?: string,"section": string,"semester": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"professor_id"?: string,"section"?: string,"semester"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "course_professor_id_fkey"
      columns: ["professor_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"course_assistant": {
                  Row: {
                    "course_id": string,"created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"created_at"?: string,"user_id": string
                  }
                  Update: {
                    "course_id"?: string,"created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "course_assistant_course_id_user_id_fkey"
      columns: ["course_id","user_id"]
isOneToOne: true
      referencedRelation: "enrollment"
      referencedColumns: ["course_id","student_id"]
    }
                  ]
                },"course_invite": {
                  Row: {
                    "course_id": string,"invite_code": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"invite_code": string
                  }
                  Update: {
                    "course_id"?: string,"invite_code"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "course_invite_course_id_fkey"
      columns: ["course_id"]
isOneToOne: true
      referencedRelation: "course"
      referencedColumns: ["id"]
    }
                  ]
                },"enrollment": {
                  Row: {
                    "course_id": string,"created_at": string,"student_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"created_at"?: string,"student_id": string
                  }
                  Update: {
                    "course_id"?: string,"created_at"?: string,"student_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "enrollment_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "course"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enrollment_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"first_check": {
                  Row: {
                    "checked_at": string,"criteria": NonNullable<Json>,"criteria_version": number,"opinions": NonNullable<Json>,"status": string,"submission_id": string,"submitted_at": string,"suspicious": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "checked_at"?: string,"criteria": NonNullable<Json>,"criteria_version": number,"opinions"?: NonNullable<Json>,"status": string,"submission_id": string,"submitted_at": string,"suspicious"?: boolean
                  }
                  Update: {
                    "checked_at"?: string,"criteria"?: NonNullable<Json>,"criteria_version"?: number,"opinions"?: NonNullable<Json>,"status"?: string,"submission_id"?: string,"submitted_at"?: string,"suspicious"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "first_check_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: true
      referencedRelation: "submission"
      referencedColumns: ["id"]
    }
                  ]
                },"first_check_queue": {
                  Row: {
                    "assignment_id": string,"claimed_at": string | null,"queued_at": string,"submission_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assignment_id": string,"claimed_at"?: string | null,"queued_at"?: string,"submission_id": string
                  }
                  Update: {
                    "assignment_id"?: string,"claimed_at"?: string | null,"queued_at"?: string,"submission_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "first_check_queue_assignment_id_fkey"
      columns: ["assignment_id"]
isOneToOne: false
      referencedRelation: "assignment"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "first_check_queue_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: true
      referencedRelation: "submission"
      referencedColumns: ["id"]
    }
                  ]
                },"first_check_run": {
                  Row: {
                    "assignment_id": string,"requested_at": string,"total": number
                  }
                  ComputedFields: never
                  Insert: {
                    "assignment_id": string,"requested_at"?: string,"total": number
                  }
                  Update: {
                    "assignment_id"?: string,"requested_at"?: string,"total"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "first_check_run_assignment_id_fkey"
      columns: ["assignment_id"]
isOneToOne: true
      referencedRelation: "assignment"
      referencedColumns: ["id"]
    }
                  ]
                },"github_connection": {
                  Row: {
                    "access_expires_at": string | null,"access_token": string,"github_login": string,"refresh_expires_at": string | null,"refresh_token": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "access_expires_at"?: string | null,"access_token": string,"github_login": string,"refresh_expires_at"?: string | null,"refresh_token"?: string | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "access_expires_at"?: string | null,"access_token"?: string,"github_login"?: string,"refresh_expires_at"?: string | null,"refresh_token"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "github_connection_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"grade_appeal": {
                  Row: {
                    "answer": string | null,"answered_at": string | null,"answered_by": string | null,"assignment_id": string,"body": string,"created_at": string,"student_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answer"?: string | null,"answered_at"?: string | null,"answered_by"?: string | null,"assignment_id": string,"body": string,"created_at"?: string,"student_id"?: string
                  }
                  Update: {
                    "answer"?: string | null,"answered_at"?: string | null,"answered_by"?: string | null,"assignment_id"?: string,"body"?: string,"created_at"?: string,"student_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "grade_appeal_answered_by_fkey"
      columns: ["answered_by"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "grade_appeal_assignment_id_fkey"
      columns: ["assignment_id"]
isOneToOne: false
      referencedRelation: "assignment"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "grade_appeal_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"grading_criterion": {
                  Row: {
                    "assignment_id": string,"description": string,"id": string,"name": string,"points": number,"position": number
                  }
                  ComputedFields: never
                  Insert: {
                    "assignment_id": string,"description"?: string,"id"?: string,"name": string,"points": number,"position": number
                  }
                  Update: {
                    "assignment_id"?: string,"description"?: string,"id"?: string,"name"?: string,"points"?: number,"position"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "grading_criterion_assignment_id_fkey"
      columns: ["assignment_id"]
isOneToOne: false
      referencedRelation: "assignment"
      referencedColumns: ["id"]
    }
                  ]
                },"notification": {
                  Row: {
                    "appeal_assignment_id": string | null,"created_at": string,"id": string,"kind": string,"post_id": string | null,"read_at": string | null,"recipient_id": string,"review_id": string | null,"submission_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "appeal_assignment_id"?: string | null,"created_at"?: string,"id"?: string,"kind": string,"post_id"?: string | null,"read_at"?: string | null,"recipient_id": string,"review_id"?: string | null,"submission_id"?: string | null
                  }
                  Update: {
                    "appeal_assignment_id"?: string | null,"created_at"?: string,"id"?: string,"kind"?: string,"post_id"?: string | null,"read_at"?: string | null,"recipient_id"?: string,"review_id"?: string | null,"submission_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_appeal_assignment_id_recipient_id_fkey"
      columns: ["appeal_assignment_id","recipient_id"]
isOneToOne: false
      referencedRelation: "grade_appeal"
      referencedColumns: ["assignment_id","student_id"]
    },{
      foreignKeyName: "notification_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "post"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_recipient_id_fkey"
      columns: ["recipient_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_review_id_fkey"
      columns: ["review_id"]
isOneToOne: false
      referencedRelation: "review"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "submission"
      referencedColumns: ["id"]
    }
                  ]
                },"post": {
                  Row: {
                    "author_id": string,"body": string,"category": Database["public"]['Enums']["post_category"] | null,"course_id": string | null,"created_at": string,"id": string,"is_notice": boolean,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string,"body": string,"category"?: Database["public"]['Enums']["post_category"] | null,"course_id"?: string | null,"created_at"?: string,"id"?: string,"is_notice"?: boolean,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"category"?: Database["public"]['Enums']["post_category"] | null,"course_id"?: string | null,"created_at"?: string,"id"?: string,"is_notice"?: boolean,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "course"
      referencedColumns: ["id"]
    }
                  ]
                },"post_comment": {
                  Row: {
                    "author_id": string,"body": string,"created_at": string,"id": string,"post_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string,"body": string,"created_at"?: string,"id"?: string,"post_id": string,"updated_at"?: string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"created_at"?: string,"id"?: string,"post_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_comment_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_comment_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "post"
      referencedColumns: ["id"]
    }
                  ]
                },"post_like": {
                  Row: {
                    "created_at": string,"id": string,"post_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"post_id": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"post_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_like_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "post"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_like_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"profile": {
                  Row: {
                    "bio": string,"created_at": string,"id": string,"name": string,"role": Database["public"]['Enums']["role"],"student_number": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "bio"?: string,"created_at"?: string,"id": string,"name": string,"role"?: Database["public"]['Enums']["role"],"student_number"?: string | null
                  }
                  Update: {
                    "bio"?: string,"created_at"?: string,"id"?: string,"name"?: string,"role"?: Database["public"]['Enums']["role"],"student_number"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"profile_contact": {
                  Row: {
                    "contact_visibility": Database["public"]['Enums']["contact_visibility"],"github": string | null,"id": string,"open_chat_url": string | null,"show_email": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "contact_visibility"?: Database["public"]['Enums']["contact_visibility"],"github"?: string | null,"id": string,"open_chat_url"?: string | null,"show_email"?: boolean
                  }
                  Update: {
                    "contact_visibility"?: Database["public"]['Enums']["contact_visibility"],"github"?: string | null,"id"?: string,"open_chat_url"?: string | null,"show_email"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_contact_id_fkey"
      columns: ["id"]
isOneToOne: true
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_file": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"owner_id": string,"size": number,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"owner_id": string,"size": number,"storage_path": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"owner_id"?: string,"size"?: number,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_file_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_private": {
                  Row: {
                    "id": string,"pending_student_number": string | null,"phone": string,"privacy_consented_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"pending_student_number"?: string | null,"phone": string,"privacy_consented_at": string
                  }
                  Update: {
                    "id"?: string,"pending_student_number"?: string | null,"phone"?: string,"privacy_consented_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_private_id_fkey"
      columns: ["id"]
isOneToOne: true
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"recommendation": {
                  Row: {
                    "created_at": string,"recommended_by": string | null,"submission_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"recommended_by"?: string | null,"submission_id": string
                  }
                  Update: {
                    "created_at"?: string,"recommended_by"?: string | null,"submission_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "recommendation_recommended_by_fkey"
      columns: ["recommended_by"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recommendation_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: true
      referencedRelation: "submission"
      referencedColumns: ["id"]
    }
                  ]
                },"report": {
                  Row: {
                    "chat_message_id": string | null,"closed_at": string | null,"comment_id": string | null,"created_at": string,"id": string,"post_id": string | null,"reason": string,"reporter_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chat_message_id"?: string | null,"closed_at"?: string | null,"comment_id"?: string | null,"created_at"?: string,"id"?: string,"post_id"?: string | null,"reason": string,"reporter_id"?: string
                  }
                  Update: {
                    "chat_message_id"?: string | null,"closed_at"?: string | null,"comment_id"?: string | null,"created_at"?: string,"id"?: string,"post_id"?: string | null,"reason"?: string,"reporter_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "report_chat_message_id_fkey"
      columns: ["chat_message_id"]
isOneToOne: false
      referencedRelation: "chat_message"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "report_comment_id_fkey"
      columns: ["comment_id"]
isOneToOne: false
      referencedRelation: "post_comment"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "report_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "post"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "report_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"review": {
                  Row: {
                    "author_id": string,"body": string,"created_at": string,"end_line": number | null,"id": string,"path": string | null,"start_line": number | null,"submission_id": string,"updated_at": string,"version_submitted_at": string | null,"author_role": string | null,"can_delete": boolean | null,"can_edit": boolean | null
                  }
                  ComputedFields: "author_role" | "can_delete" | "can_edit"
                  Insert: {
                    "author_id"?: string,"body": string,"created_at"?: string,"end_line"?: number | null,"id"?: string,"path"?: string | null,"start_line"?: number | null,"submission_id": string,"updated_at"?: string,"version_submitted_at"?: string | null
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"created_at"?: string,"end_line"?: number | null,"id"?: string,"path"?: string | null,"start_line"?: number | null,"submission_id"?: string,"updated_at"?: string,"version_submitted_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "review_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "review_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "submission"
      referencedColumns: ["id"]
    }
                  ]
                },"review_summary": {
                  Row: {
                    "code_included": boolean,"created_at": string,"fingerprint": string,"strengths": NonNullable<Json>,"submission_id": string,"weaknesses": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "code_included": boolean,"created_at"?: string,"fingerprint": string,"strengths": NonNullable<Json>,"submission_id": string,"weaknesses": NonNullable<Json>
                  }
                  Update: {
                    "code_included"?: boolean,"created_at"?: string,"fingerprint"?: string,"strengths"?: NonNullable<Json>,"submission_id"?: string,"weaknesses"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "review_summary_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: true
      referencedRelation: "submission"
      referencedColumns: ["id"]
    }
                  ]
                },"self_check": {
                  Row: {
                    "created_at": string,"criteria": NonNullable<Json>,"criteria_version": number,"id": string,"opinions": NonNullable<Json>,"submission_id": string,"submitted_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"criteria": NonNullable<Json>,"criteria_version": number,"id"?: string,"opinions": NonNullable<Json>,"submission_id": string,"submitted_at": string
                  }
                  Update: {
                    "created_at"?: string,"criteria"?: NonNullable<Json>,"criteria_version"?: number,"id"?: string,"opinions"?: NonNullable<Json>,"submission_id"?: string,"submitted_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "self_check_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "submission"
      referencedColumns: ["id"]
    }
                  ]
                },"self_check_usage": {
                  Row: {
                    "assignment_id": string,"student_id": string | null,"team_no": number | null,"used": number
                  }
                  ComputedFields: never
                  Insert: {
                    "assignment_id": string,"student_id"?: string | null,"team_no"?: number | null,"used"?: number
                  }
                  Update: {
                    "assignment_id"?: string,"student_id"?: string | null,"team_no"?: number | null,"used"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "self_check_usage_assignment_id_fkey"
      columns: ["assignment_id"]
isOneToOne: false
      referencedRelation: "assignment"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "self_check_usage_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"submission": {
                  Row: {
                    "assignment_id": string,"id": string,"student_id": string,"submitted_at": string,"team_no": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "assignment_id": string,"id"?: string,"student_id": string,"submitted_at"?: string,"team_no"?: number | null
                  }
                  Update: {
                    "assignment_id"?: string,"id"?: string,"student_id"?: string,"submitted_at"?: string,"team_no"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "submission_assignment_id_fkey"
      columns: ["assignment_id"]
isOneToOne: false
      referencedRelation: "assignment"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "submission_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"submission_file": {
                  Row: {
                    "id": string,"kind": Database["public"]['Enums']["file_kind"],"path": string,"size": number,"storage_path": string,"submission_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"kind"?: Database["public"]['Enums']["file_kind"],"path": string,"size": number,"storage_path": string,"submission_id": string
                  }
                  Update: {
                    "id"?: string,"kind"?: Database["public"]['Enums']["file_kind"],"path"?: string,"size"?: number,"storage_path"?: string,"submission_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "submission_file_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "submission"
      referencedColumns: ["id"]
    }
                  ]
                },"submission_history": {
                  Row: {
                    "id": string,"submission_id": string,"submitted_at": string,"submitted_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"submission_id": string,"submitted_at": string,"submitted_by"?: string | null
                  }
                  Update: {
                    "id"?: string,"submission_id"?: string,"submitted_at"?: string,"submitted_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "submission_history_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "submission"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "submission_history_submitted_by_fkey"
      columns: ["submitted_by"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"submission_history_file": {
                  Row: {
                    "history_id": string,"id": string,"kind": Database["public"]['Enums']["file_kind"],"path": string,"size": number,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "history_id": string,"id"?: string,"kind": Database["public"]['Enums']["file_kind"],"path": string,"size": number,"storage_path": string
                  }
                  Update: {
                    "history_id"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["file_kind"],"path"?: string,"size"?: number,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "submission_history_file_history_id_fkey"
      columns: ["history_id"]
isOneToOne: false
      referencedRelation: "submission_history"
      referencedColumns: ["id"]
    }
                  ]
                },"submission_like": {
                  Row: {
                    "created_at": string,"id": string,"submission_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"submission_id": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"submission_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "submission_like_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "submission"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "submission_like_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"survey_response": {
                  Row: {
                    "answers": NonNullable<Json>,"post_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answers": NonNullable<Json>,"post_id": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "answers"?: NonNullable<Json>,"post_id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "survey_response_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "team_draw"
      referencedColumns: ["post_id"]
    },{
      foreignKeyName: "survey_response_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"team_draw": {
                  Row: {
                    "course_id": string,"criteria": string,"drawing_started_at": string | null,"edited_at": string | null,"excluded": (string)[],"mode": Database["public"]['Enums']["team_draw_mode"],"post_id": string,"published_at": string | null,"questions": NonNullable<Json>,"status": Database["public"]['Enums']["team_draw_status"],"survey_due_at": string | null,"team_size": number
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"criteria"?: string,"drawing_started_at"?: string | null,"edited_at"?: string | null,"excluded"?: (string)[],"mode": Database["public"]['Enums']["team_draw_mode"],"post_id": string,"published_at"?: string | null,"questions"?: NonNullable<Json>,"status"?: Database["public"]['Enums']["team_draw_status"],"survey_due_at"?: string | null,"team_size": number
                  }
                  Update: {
                    "course_id"?: string,"criteria"?: string,"drawing_started_at"?: string | null,"edited_at"?: string | null,"excluded"?: (string)[],"mode"?: Database["public"]['Enums']["team_draw_mode"],"post_id"?: string,"published_at"?: string | null,"questions"?: NonNullable<Json>,"status"?: Database["public"]['Enums']["team_draw_status"],"survey_due_at"?: string | null,"team_size"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "team_draw_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "course"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_draw_post_id_fkey"
      columns: ["post_id"]
isOneToOne: true
      referencedRelation: "post"
      referencedColumns: ["id"]
    }
                  ]
                },"team_draw_note": {
                  Row: {
                    "post_id": string,"rationale": string
                  }
                  ComputedFields: never
                  Insert: {
                    "post_id": string,"rationale": string
                  }
                  Update: {
                    "post_id"?: string,"rationale"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "team_draw_note_post_id_fkey"
      columns: ["post_id"]
isOneToOne: true
      referencedRelation: "team_draw"
      referencedColumns: ["post_id"]
    }
                  ]
                },"team_member": {
                  Row: {
                    "course_id": string,"guest_name": string | null,"id": string,"post_id": string,"team_no": number | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"guest_name"?: string | null,"id"?: string,"post_id": string,"team_no"?: number | null,"user_id"?: string | null
                  }
                  Update: {
                    "course_id"?: string,"guest_name"?: string | null,"id"?: string,"post_id"?: string,"team_no"?: number | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "team_member_course_id_user_id_fkey"
      columns: ["course_id","user_id"]
isOneToOne: false
      referencedRelation: "enrollment"
      referencedColumns: ["course_id","student_id"]
    },{
      foreignKeyName: "team_member_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "team_draw"
      referencedColumns: ["post_id"]
    },{
      foreignKeyName: "team_member_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "add_profile_file":
{ Args: { "file_name": string,"storage_path": string }; Returns: string
                           },
"admin_list_users":
{ Args: { "query": string }; Returns: {
              "created_at": string,"email": string,"email_confirmed_at": string,"id": string,"name": string,"role": Database["public"]['Enums']["role"],"student_number": string
            }[]
                           },
"admin_promote_to_professor":
{ Args: { "target_user": string }; Returns: undefined
                           },
"admin_set_student_number":
{ Args: { "new_student_number": string,"target_user": string }; Returns: undefined
                           },
"agree_to_ai_notice":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"ai_notice_version":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"assert_admin":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"assert_school_email":
{ Args: { "email": string }; Returns: undefined
                           },
"assignment_file_course":
{ Args: { "object_name": string }; Returns: string
                           },
"attach_assignment_file":
{ Args: { "name": string,"storage_path": string,"target_assignment": string }; Returns: string
                           },
"author_contacts":
{ Args: { "target": string }; Returns: {
              "email": string,"github": string,"open_chat_url": string
            }[]
                           },
"author_role":
{ Args: { "": Database["public"]['Tables']["review"]['Row'] }; Returns: { error: true } & "the function public.author_role with parameter or with a single unnamed json/jsonb parameter, but no matches were found in the schema cache"
                           },
"can_answer_survey":
{ Args: { "target_post": string }; Returns: boolean
                           },
"can_appeal":
{ Args: { "target_assignment": string }; Returns: boolean
                           },
"can_delete":
{ Args: { "": Database["public"]['Tables']["review"]['Row'] }; Returns: { error: true } & "the function public.can_delete with parameter or with a single unnamed json/jsonb parameter, but no matches were found in the schema cache"
                           },
"can_delete_review":
{ Args: { "review_author": string,"target_submission": string }; Returns: boolean
                           },
"can_edit":
{ Args: { "": Database["public"]['Tables']["review"]['Row'] }; Returns: { error: true } & "the function public.can_edit with parameter or with a single unnamed json/jsonb parameter, but no matches were found in the schema cache"
                           },
"can_edit_review":
{ Args: { "review_author": string }; Returns: boolean
                           },
"can_moderate_board":
{ Args: { "target_course"?: string }; Returns: boolean
                           },
"can_read_assignment_file":
{ Args: { "object_name": string }; Returns: boolean
                           },
"can_read_submission_object":
{ Args: { "object_name": string }; Returns: boolean
                           },
"can_run_first_check":
{ Args: { "target_assignment": string }; Returns: boolean
                           },
"can_submit":
{ Args: { "target_assignment": string }; Returns: boolean
                           },
"can_use_board":
{ Args: { "target_course": string }; Returns: boolean
                           },
"can_use_post":
{ Args: { "target_post": string }; Returns: boolean
                           },
"can_view_submission":
{ Args: { "target_submission": string }; Returns: boolean
                           },
"can_write_board":
{ Args: { "target_course": string }; Returns: boolean
                           },
"can_write_submission_object":
{ Args: { "object_name": string }; Returns: boolean
                           },
"claim_first_check":
{ Args: { "max_count": number,"target_assignment": string }; Returns: {
              "claimed_at": string,"submission_id": string
            }[]
                           },
"claim_team_draw":
{ Args: { "target_post": string }; Returns: string
                           },
"course_roster":
{ Args: { "target_course": string }; Returns: {
              "email": string,"is_assistant": boolean,"name": string,"student_id": string,"student_number": string
            }[]
                           },
"create_team_draw":
{ Args: { "body": string,"criteria"?: string,"mode": Database["public"]['Enums']["team_draw_mode"],"questions"?: Json,"survey_due_at"?: string,"target_course": string,"team_size": number,"title": string }; Returns: string
                           },
"delete_assignment":
{ Args: { "target_assignment": string }; Returns: {
              "bucket_id": string,"name": string
            }[]
                           },
"delete_submission":
{ Args: { "target_assignment": string }; Returns: (string)[]
                           },
"detach_assignment_file":
{ Args: { "target_file": string }; Returns: string
                           },
"finish_team_draw":
{ Args: { "claimed_at": string,"rationale"?: string,"target_post": string,"teams": Json }; Returns: boolean
                           },
"first_check_progress":
{ Args: { "target_assignment": string }; Returns: {
              "remaining": number,"total": number
            }[]
                           },
"has_ai_consent":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_assignment_staff":
{ Args: { "target_assignment": string }; Returns: boolean
                           },
"is_course_member":
{ Args: { "target_course": string }; Returns: boolean
                           },
"is_course_professor":
{ Args: { "target_course": string }; Returns: boolean
                           },
"is_enrolled":
{ Args: { "target_course": string }; Returns: boolean
                           },
"is_professor":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_professor_or_assistant":
{ Args: { "target_course": string }; Returns: boolean
                           },
"is_profile_file_object":
{ Args: { "object_name": string }; Returns: boolean
                           },
"is_reported_chat_message":
{ Args: { "target_message": string }; Returns: boolean
                           },
"is_submission_author":
{ Args: { "target_submission": string }; Returns: boolean
                           },
"is_submission_author_or_staff":
{ Args: { "target_submission": string }; Returns: boolean
                           },
"is_submission_course_professor":
{ Args: { "target_submission": string }; Returns: boolean
                           },
"is_submission_course_staff":
{ Args: { "target_submission": string }; Returns: boolean
                           },
"is_submitted_object":
{ Args: { "object_name": string }; Returns: boolean
                           },
"is_team_draw":
{ Args: { "target_post": string }; Returns: boolean
                           },
"issue_invite_code":
{ Args: { "target_course": string }; Returns: string
                           },
"join_course":
{ Args: { "code": string }; Returns: string
                           },
"login_email_for_student_number":
{ Args: { "candidate": string }; Returns: string
                           },
"member_submission_ids":
{ Args: { "target_user": string }; Returns: string[]
                           },
"my_course_role":
{ Args: { "target_course": string }; Returns: string
                           },
"my_github_login":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"my_profile_file_objects":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
                           },
"my_profile_folder_usage":
{ Args: Record<PropertyKey, never>; Returns: Record<string, unknown>
                           },
"my_submission":
{ Args: { "target_assignment": string }; Returns: string
                           },
"my_team_no":
{ Args: { "target_assignment": string }; Returns: number
                           },
"new_invite_code":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"post_course":
{ Args: { "target_post": string }; Returns: string
                           },
"prepare_withdrawal":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
                           },
"profile_files_limit":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"publish_team_draw":
{ Args: { "target_post": string }; Returns: undefined
                           },
"purge_chat_messages":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"purge_unverified_users":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"recent_chat_messages":
{ Args: Record<PropertyKey, never>; Returns: {
              "alias": number,"body": string,"created_at": string,"id": string,"mine": boolean
            }[]
                           },
"recent_recommendations":
{ Args: Record<PropertyKey, never>; Returns: {
              "assignment_id": string,"assignment_title": string,"course_id": string,"course_name": string,"recommended_at": string,"student_name": string,"submission_id": string
            }[]
                           },
"refund_self_check":
{ Args: { "target_assignment": string,"target_student": string }; Returns: undefined
                           },
"regenerate_invite_code":
{ Args: { "target_course": string }; Returns: string
                           },
"request_first_check":
{ Args: { "target_assignment": string }; Returns: number
                           },
"review_author_role":
{ Args: { "review_author": string,"target_submission": string }; Returns: string
                           },
"review_summary_fingerprint":
{ Args: { "target_submission": string }; Returns: string
                           },
"review_summary_state":
{ Args: { "target_submission": string }; Returns: string
                           },
"save_grading_criteria":
{ Args: { "criteria": Json,"target_assignment": string }; Returns: number
                           },
"search":
{ Args: { "query": string }; Returns: {
              "assignment_id": string,"course_id": string,"detail": string,"kind": string,"section": string,"semester": string,"submission_id": string,"title": string,"user_id": string
            }[]
                           },
"self_check_limit":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"send_chat_message":
{ Args: { "message": string }; Returns: {
              "alias": number,"body": string,"created_at": string,"id": string
            }[]
                           },
"shares_course_with":
{ Args: { "other": string }; Returns: boolean
                           },
"start_self_check":
{ Args: { "target_assignment": string }; Returns: number
                           },
"student_number_taken":
{ Args: { "candidate": string }; Returns: boolean
                           },
"submission_member_ids":
{ Args: { "target_submission": string }; Returns: string[]
                           },
"submission_status":
{ Args: { "target_assignment": string }; Returns: {
              "name": string,"student_id": string,"student_number": string,"submission_id": string,"submitted_at": string
            }[]
                           },
"submission_team":
{ Args: { "target_submission": string }; Returns: {
              "name": string,"student_number": string,"user_id": string
            }[]
                           },
"submit_files":
{ Args: { "files": Json,"target_assignment": string }; Returns: (string)[]
                           },
"team_draw_course":
{ Args: { "target_post": string }; Returns: string
                           },
"team_draw_people":
{ Args: { "target_post": string }; Returns: {
              "answers": Json,"key": string
            }[]
                           },
"team_submission_status":
{ Args: { "target_assignment": string }; Returns: {
              "members": Json,"submission_id": string,"submitted_at": string,"team_no": number
            }[]
                           },
"unverified_users_to_purge":
{ Args: { "max_age": string }; Returns: {
              "created_at": string,"email": string,"id": string
            }[]
                           },
"upcoming_deadlines":
{ Args: { "within"?: string }; Returns: {
              "assignment_id": string,"course_id": string,"course_name": string,"due_at": string,"title": string
            }[]
                           },
"update_my_profile":
{ Args: { "contact_visibility": Database["public"]['Enums']["contact_visibility"],"github"?: string,"new_name": string,"open_chat_url"?: string,"show_email": boolean }; Returns: undefined
                           },
"valid_survey_questions":
{ Args: { "questions": Json }; Returns: boolean
                           }
          }
          Enums: {
            "contact_visibility": "public"|"course"|"private","file_kind": "text"|"binary","post_category": "free"|"question"|"career"|"info"|"etc","role": "student"|"professor"|"admin","team_draw_mode": "random"|"survey","team_draw_status": "open"|"drawing"|"failed"|"drafted"|"published","visibility": "private"|"course"|"campus"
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
            "contact_visibility": ["public", "course", "private"],"file_kind": ["text", "binary"],"post_category": ["free", "question", "career", "info", "etc"],"role": ["student", "professor", "admin"],"team_draw_mode": ["random", "survey"],"team_draw_status": ["open", "drawing", "failed", "drafted", "published"],"visibility": ["private", "course", "campus"]
          }
        }
} as const
