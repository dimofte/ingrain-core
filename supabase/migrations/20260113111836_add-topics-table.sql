alter table "public"."lessons" drop constraint "lessons_section_id_fkey";


  create table "public"."topics" (
    "id" uuid not null default gen_random_uuid(),
    "section_id" uuid,
    "name" text not null,
    "description" text,
    "order" smallint not null,
    "created_at" timestamp with time zone default now()
      );


alter table "public"."topics" enable row level security;

alter table "public"."lessons" drop column "description";

alter table "public"."lessons" drop column "duration_minutes";

alter table "public"."lessons" drop column "lesson_order";

alter table "public"."lessons" drop column "section_id";

alter table "public"."lessons" add column "order" smallint not null;

alter table "public"."lessons" add column "topic_id" uuid;

alter table "public"."user_course_progress" add column "current_topic_id" uuid;

CREATE INDEX idx_lessons_topic_id ON public.lessons USING btree (topic_id);

CREATE INDEX idx_topics_section_id ON public.topics USING btree (section_id);

CREATE UNIQUE INDEX topics_pkey ON public.topics USING btree (id);

alter table "public"."topics" add constraint "topics_pkey" PRIMARY KEY using index "topics_pkey";

alter table "public"."lessons" add constraint "lessons_topic_id_fkey" FOREIGN KEY (topic_id) REFERENCES public.topics(id) ON DELETE CASCADE not valid;

alter table "public"."lessons" validate constraint "lessons_topic_id_fkey";

alter table "public"."topics" add constraint "topics_section_id_fkey" FOREIGN KEY (section_id) REFERENCES public.sections(id) ON DELETE CASCADE not valid;

alter table "public"."topics" validate constraint "topics_section_id_fkey";

alter table "public"."user_course_progress" add constraint "user_course_progress_current_topic_id_fkey" FOREIGN KEY (current_topic_id) REFERENCES public.topics(id) not valid;

alter table "public"."user_course_progress" validate constraint "user_course_progress_current_topic_id_fkey";

grant delete on table "public"."topics" to "anon";

grant insert on table "public"."topics" to "anon";

grant references on table "public"."topics" to "anon";

grant select on table "public"."topics" to "anon";

grant trigger on table "public"."topics" to "anon";

grant truncate on table "public"."topics" to "anon";

grant update on table "public"."topics" to "anon";

grant delete on table "public"."topics" to "authenticated";

grant insert on table "public"."topics" to "authenticated";

grant references on table "public"."topics" to "authenticated";

grant select on table "public"."topics" to "authenticated";

grant trigger on table "public"."topics" to "authenticated";

grant truncate on table "public"."topics" to "authenticated";

grant update on table "public"."topics" to "authenticated";

grant delete on table "public"."topics" to "service_role";

grant insert on table "public"."topics" to "service_role";

grant references on table "public"."topics" to "service_role";

grant select on table "public"."topics" to "service_role";

grant trigger on table "public"."topics" to "service_role";

grant truncate on table "public"."topics" to "service_role";

grant update on table "public"."topics" to "service_role";


  create policy "Topics are viewable by everyone"
  on "public"."topics"
  as permissive
  for select
  to public
using (true);



