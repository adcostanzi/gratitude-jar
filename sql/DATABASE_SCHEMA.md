# Gratitude Jar Database Documentation
## Summary

- [Introduction](#introduction)
- [Database Type](#database-type)
- [Table Structure](#table-structure)
	- [auth.users](#auth.users)
	- [access](#access)
	- [gratitude_entry](#gratitude_entry)
	- [permission](#permission)
	- [reminder_deliveries](#reminder_deliveries)
	- [reminder_preferences](#reminder_preferences)
	- [tags](#tags)
	- [tags_entry](#tags_entry)
- [Relationships](#relationships)
- [Database Diagram](#database-diagram)

## Introduction
This Document was created using DrawDB

## Database type

- **Database system:** PostgreSQL
## Table structure

### auth.users

| Name   | Type | Settings        | References | Note |
| ------ | ---- | --------------- | ---------- | ---- |
| **id** | UUID | 🔑 PK, not null |            |      | 


### access

| Name            | Type         | Settings        | References | Note |
| --------------- | ------------ | --------------- | ---------- | ---- |
| **id**          | UUID         | 🔑 PK, not null |            |      |
| **access_type** | VARCHAR(255) | not null        |            |      | 


### gratitude_entry

| Name         | Type        | Settings                                    | References                        | Note |
| ------------ | ----------- | ------------------------------------------- | --------------------------------- | ---- |
| **id**       | UUID        | 🔑 PK, not null, default: gen_random_uuid() |                                   |      |
| **owner_id** | UUID        | not null                                    | fk_gratitude_entry_owner_id_users |      |
| **content**  | TEXT        | not null                                    |                                   |      |
| **created**  | TIMESTAMPTZ | not null, default: now()                    |                                   |      | 


### permission

| Name          | Type | Settings        | References | Note |
| ------------- | ---- | --------------- | ---------- | ---- |
| **id**        | UUID | 🔑 PK, not null |            |      |
| **entry_id**  | UUID | not null        |            |      |
| **user_id**   | UUID | not null        |            |      |
| **access_id** | UUID | not null        |            |      |
| **owner_id**  | UUID | not null        |            |      |
| **created**   | DATE | not null        |            |      | 


### reminder_deliveries

| Name                | Type        | Settings                                    | References                           | Note |
| ------------------- | ----------- | ------------------------------------------- | ------------------------------------ | ---- |
| **id**              | UUID        | 🔑 PK, not null, default: gen_random_uuid() |                                      |      |
| **user_id**         | UUID        | not null                                    | fk_reminder_deliveries_user_id_users |      |
| **local_date**      | DATE        | not null                                    |                                      |      |
| **status**          | TEXT        | not null, default: pending                  |                                      |      |
| **attempts**        | INTEGER     | not null, default: 0                        |                                      |      |
| **resend_email_id** | TEXT        | not null                                    |                                      |      |
| **created_at**      | TIMESTAMPTZ | not null, default: now()                    |                                      |      |
| **lease_until**     | TIMESTAMPTZ | not null                                    |                                      |      |
| **lease_token**     | UUID        | not null                                    |                                      |      |
| **last_error**      | TEXT        | not null                                    |                                      |      | 


#### Unique constraints
| Name                                       | Columns             |
| ------------------------------------------ | ------------------- |
| reminder_deliveries_user_id_local_date_key | user_id, local_date |
### reminder_preferences

| Name              | Type    | Settings                          | References                            | Note |
| ----------------- | ------- | --------------------------------- | ------------------------------------- | ---- |
| **user_id**       | UUID    | 🔑 PK, not null                   | fk_reminder_preferences_user_id_users |      |
| **enabled**       | BOOLEAN | not null, default: false          |                                       |      |
| **reminder_time** | TIME    | not null, default: 20:00:00       |                                       |      |
| **timezone**      | TEXT    | not null, default: America/Denver |                                       |      | 


### tags

| Name     | Type         | Settings                                    | References | Note |
| -------- | ------------ | ------------------------------------------- | ---------- | ---- |
| **id**   | UUID         | 🔑 PK, not null, default: gen_random_uuid() |            |      |
| **name** | VARCHAR(255) | not null                                    |            |      | 


### tags_entry

| Name         | Type | Settings        | References | Note |
| ------------ | ---- | --------------- | ---------- | ---- |
| **entry_id** | UUID | 🔑 PK, not null |            |      |
| **tag_id**   | UUID | 🔑 PK, not null |            |      | 


## Relationships

- **gratitude_entry to auth.users**: many_to_one
- **reminder_deliveries to auth.users**: many_to_one
- **reminder_preferences to auth.users**: many_to_one

## Database Diagram

```mermaid
erDiagram
	gratitude_entry }o--|| auth.users : references
	reminder_deliveries }o--|| auth.users : references
	reminder_preferences }o--|| auth.users : references

	auth.users {
		UUID id
	}

	access {
		UUID id
		VARCHAR(255) access_type
	}

	gratitude_entry {
		UUID id
		UUID owner_id
		TEXT content
		TIMESTAMPTZ created
	}

	permission {
		UUID id
		UUID entry_id
		UUID user_id
		UUID access_id
		UUID owner_id
		DATE created
	}

	reminder_deliveries {
		UUID id
		UUID user_id
		DATE local_date
		TEXT status
		INTEGER attempts
		TEXT resend_email_id
		TIMESTAMPTZ created_at
		TIMESTAMPTZ lease_until
		UUID lease_token
		TEXT last_error
	}

	reminder_preferences {
		UUID user_id
		BOOLEAN enabled
		TIME reminder_time
		TEXT timezone
	}

	tags {
		UUID id
		VARCHAR(255) name
	}

	tags_entry {
		UUID entry_id
		UUID tag_id
	}
```