--
-- PostgreSQL database cluster dump
--

-- Started on 2026-12-11 17:33:48

\restrict K3XPA49PHBCqhKtQveqRSnvZKQrQpRTOmuM0TxHTyduroi43nK7L2KJHVTW2EXn

SET default_transaction_read_only = off;

SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;

--
-- Roles
--

CREATE ROLE fd_manager_app;
ALTER ROLE fd_manager_app WITH NOSUPERUSER INHERIT NOCREATEROLE NOCREATEDB LOGIN NOREPLICATION NOBYPASSRLS PASSWORD 'SCRAM-SHA-256$4096:yDAyycKGLxhPmZNsUF0Oow==$GcHYAzFbDeCjpL6EaN1o/7gUdyLFd3ckMk0kF9Gnj8c=:7VhXAOdX3DQsA9VGyo0ywpBernJ8Es0pYBgVKizmUkk=';
CREATE ROLE postgres;
ALTER ROLE postgres WITH SUPERUSER INHERIT CREATEROLE CREATEDB LOGIN REPLICATION BYPASSRLS PASSWORD 'SCRAM-SHA-256$4096:HLz+B1Q/wOHD+9CguOiuRQ==$AY6NWA7PjOAUizYyTbVRE2FJY3EciNjitGgoaNTynLA=:88H3YD5SFSABoZ73FQykXArklbwTcEU08MlrEACIqGY=';

--
-- User Configurations
--








\unrestrict K3XPA49PHBCqhKtQveqRSnvZKQrQpRTOmuM0TxHTyduroi43nK7L2KJHVTW2EXn

--
-- Databases
--

--
-- Database "template1" dump
--

\connect template1

--
-- PostgreSQL database dump
--

\restrict xsAM9LcerJqAc1GB8OBeZADG8Bq2wb4x3Ei518aEWo1LSbZoBEly6Zz7CKiOhHO

-- Dumped from database version 18.7
-- Dumped by pg_dump version 18.7

-- Started on 2026-12-11 17:33:48

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

-- Completed on 2026-12-11 17:33:48

--
-- PostgreSQL database dump complete
--

\unrestrict xsAM9LcerJqAc1GB8OBeZADG8Bq2wb4x3Ei518aEWo1LSbZoBEly6Zz7CKiOhHO

--
-- Database "fd_manager" dump
--

--
-- PostgreSQL database dump
--

\restrict HO4s29y7FdqLRUSu67PdZJyR0p41uKbhOm28zZ3QcgElkb58XlbDWXLhfaJsxOF

-- Dumped from database version 18.7
-- Dumped by pg_dump version 18.7

-- Started on 2026-12-11 17:33:48

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- TOC entry 5036 (class 1262 OID 16390)
-- Name: fd_manager; Type: DATABASE; Schema: -; Owner: fd_manager_app
--

CREATE DATABASE fd_manager WITH TEMPLATE = template0 ENCODING = 'UTF8' LOCALE_PROVIDER = libc LOCALE = 'English_India.1252';


ALTER DATABASE fd_manager OWNER TO fd_manager_app;

\unrestrict HO4s29y7FdqLRUSu67PdZJyR0p41uKbhOm28zZ3QcgElkb58XlbDWXLhfaJsxOF
\connect fd_manager
\restrict HO4s29y7FdqLRUSu67PdZJyR0p41uKbhOm28zZ3QcgElkb58XlbDWXLhfaJsxOF

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 219 (class 1259 OID 16391)
-- Name: alembic_version; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.alembic_version (
    version_num character varying(32) NOT NULL
);


ALTER TABLE public.alembic_version OWNER TO postgres;

--
-- TOC entry 220 (class 1259 OID 16397)
-- Name: deposits; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.deposits (
    id character varying(36) NOT NULL,
    owner_uid character varying(128) NOT NULL,
    institution character varying(120) NOT NULL,
    customer_name character varying(120) NOT NULL,
    kind character varying(32) NOT NULL,
    principal numeric(14,2) NOT NULL,
    annual_rate numeric(5,2) NOT NULL,
    start_date date NOT NULL,
    maturity_date date NOT NULL,
    account_number character varying(32) NOT NULL,
    has_nominee boolean NOT NULL,
    nominee_name character varying(120),
    status character varying(16) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    auto_renew boolean DEFAULT false NOT NULL
);


ALTER TABLE public.deposits OWNER TO postgres;

--
-- TOC entry 221 (class 1259 OID 16424)
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    id character varying(36) NOT NULL,
    full_name character varying(120) NOT NULL,
    username character varying(32) NOT NULL,
    email character varying(254) NOT NULL,
    password_hash character varying(256) NOT NULL,
    token_version integer DEFAULT 0 NOT NULL,
    email_verified boolean DEFAULT false NOT NULL,
    email_verification_token_hash character varying(64),
    email_verification_expires_at timestamp with time zone,
    password_reset_token_hash character varying(64),
    password_reset_expires_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.users OWNER TO postgres;

--
-- TOC entry 5028 (class 0 OID 16391)
-- Dependencies: 219
-- Data for Name: alembic_version; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.alembic_version (version_num) FROM stdin;
0003_create_user_accounts
\.


--
-- TOC entry 5029 (class 0 OID 16397)
-- Dependencies: 220
-- Data for Name: deposits; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.deposits (id, owner_uid, institution, customer_name, kind, principal, annual_rate, start_date, maturity_date, account_number, has_nominee, nominee_name, status, created_at, updated_at, auto_renew) FROM stdin;
cdf977b7-ddd4-45d4-b528-146c51fd38c4	f5d039b8-3d29-496b-8a49-a6b1ae3bbf07	HDFC Bank	Kiran Mangaonkar	Fixed deposit	100000.00	7.50	2026-12-11	2027-12-11	•••• 4821	f	\N	Active	2026-12-11 14:53:57.572304+05:30	2026-12-11 14:53:57.572304+05:30	f
\.


--
-- TOC entry 5030 (class 0 OID 16424)
-- Dependencies: 221
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.users (id, full_name, username, email, password_hash, token_version, email_verified, email_verification_token_hash, email_verification_expires_at, password_reset_token_hash, password_reset_expires_at, created_at) FROM stdin;
f5d039b8-3d29-496b-8a49-a6b1ae3bbf07	Kiran Mangaonkar	admin	mangaonkarkiran@gmail.com	$argon2id$v=19$m=65536,t=3,p=4$rL3lVrWv0LepUGv9AGkmfQ$SZIC7xfQcMh7V+zthCzLNaLORIAB3uNgqN7dSekEUUE	0	f	\N	\N	\N	\N	2026-12-11 13:44:09.264934+05:30
\.


--
-- TOC entry 4870 (class 2606 OID 16396)
-- Name: alembic_version alembic_version_pkc; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.alembic_version
    ADD CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num);


--
-- TOC entry 4872 (class 2606 OID 16419)
-- Name: deposits deposits_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.deposits
    ADD CONSTRAINT deposits_pkey PRIMARY KEY (id);


--
-- TOC entry 4876 (class 2606 OID 16443)
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- TOC entry 4878 (class 2606 OID 16441)
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- TOC entry 4880 (class 2606 OID 16445)
-- Name: users users_username_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_username_key UNIQUE (username);


--
-- TOC entry 4873 (class 1259 OID 16421)
-- Name: ix_deposits_owner_created; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_deposits_owner_created ON public.deposits USING btree (owner_uid, created_at);


--
-- TOC entry 4874 (class 1259 OID 16420)
-- Name: ix_deposits_owner_uid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_deposits_owner_uid ON public.deposits USING btree (owner_uid);


-- Completed on 2026-12-11 17:33:48

--
-- PostgreSQL database dump complete
--

\unrestrict HO4s29y7FdqLRUSu67PdZJyR0p41uKbhOm28zZ3QcgElkb58XlbDWXLhfaJsxOF

--
-- Database "postgres" dump
--

\connect postgres

--
-- PostgreSQL database dump
--

\restrict ved4xtIOvrvQsiTHDMsslMzdcCyCaYXSEwSaObwB4b5rbJ5jcq5xp9gGaIovRaz

-- Dumped from database version 18.7
-- Dumped by pg_dump version 18.7

-- Started on 2026-12-11 17:33:48

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

-- Completed on 2026-12-11 17:33:49

--
-- PostgreSQL database dump complete
--

\unrestrict ved4xtIOvrvQsiTHDMsslMzdcCyCaYXSEwSaObwB4b5rbJ5jcq5xp9gGaIovRaz

-- Completed on 2026-12-11 17:33:49

--
-- PostgreSQL database cluster dump complete
--

