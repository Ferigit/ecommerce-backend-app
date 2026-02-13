--
-- PostgreSQL database dump
--

\restrict P8vOOpVSSPQ5ur6bCbxbrtpDMiaPwbXfKXJCAGQMiNGOiJr1VO6WNdttMQn9AsE

-- Dumped from database version 15.15 (Homebrew)
-- Dumped by pg_dump version 15.15 (Homebrew)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: uuid-ossp; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA public;


--
-- Name: EXTENSION "uuid-ossp"; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION "uuid-ossp" IS 'generate universally unique identifiers (UUIDs)';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: order_items; Type: TABLE; Schema: public; Owner: macbook
--

CREATE TABLE public.order_items (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    order_id uuid,
    product_id uuid,
    quantity integer NOT NULL,
    price numeric(12,2) NOT NULL,
    created_at timestamp without time zone DEFAULT now(),
    CONSTRAINT order_items_quantity_check CHECK ((quantity > 0))
);


ALTER TABLE public.order_items OWNER TO macbook;

--
-- Name: orders; Type: TABLE; Schema: public; Owner: macbook
--

CREATE TABLE public.orders (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid,
    status character varying(50) DEFAULT 'pending'::character varying,
    total_amount numeric(12,2) NOT NULL,
    payment_method character varying(50),
    shipping_address jsonb,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    CONSTRAINT orders_total_amount_check CHECK ((total_amount > (0)::numeric))
);


ALTER TABLE public.orders OWNER TO macbook;

--
-- Name: products; Type: TABLE; Schema: public; Owner: macbook
--

CREATE TABLE public.products (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    name character varying(255) NOT NULL,
    description text,
    price numeric(12,2) NOT NULL,
    quantity integer DEFAULT 0,
    category character varying(100),
    has_iranian_product boolean DEFAULT false,
    guarantee_months integer,
    rating numeric(3,2) DEFAULT 0,
    review_count integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    CONSTRAINT products_price_check CHECK ((price > (0)::numeric)),
    CONSTRAINT products_quantity_check CHECK ((quantity >= 0)),
    CONSTRAINT products_rating_check CHECK (((rating >= (0)::numeric) AND (rating <= (5)::numeric)))
);


ALTER TABLE public.products OWNER TO macbook;

--
-- Name: users; Type: TABLE; Schema: public; Owner: macbook
--

CREATE TABLE public.users (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    phone character varying(15) NOT NULL,
    email character varying(255),
    full_name character varying(100) NOT NULL,
    password_hash character varying(255) NOT NULL,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.users OWNER TO macbook;

--
-- Data for Name: order_items; Type: TABLE DATA; Schema: public; Owner: macbook
--

COPY public.order_items (id, order_id, product_id, quantity, price, created_at) FROM stdin;
\.


--
-- Data for Name: orders; Type: TABLE DATA; Schema: public; Owner: macbook
--

COPY public.orders (id, user_id, status, total_amount, payment_method, shipping_address, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: macbook
--

COPY public.products (id, name, description, price, quantity, category, has_iranian_product, guarantee_months, rating, review_count, created_at, updated_at) FROM stdin;
fa21146e-ec3d-4df4-91a7-d6353a1ca670	گوشی موبایل سامسونگ Galaxy A54	گوشی موبایل سامسونگ مدل Galaxy A54 دو سیم کارت ظرفیت 128 گیگابایت	12990000.00	50	موبایل	f	18	0.00	0	2026-02-04 00:51:37.25148	2026-02-04 00:51:37.25148
164697cb-52a0-4f38-86c1-7edfbb927981	کفش ورزشی نایکی مدل Revolution 6	کفش ورزشی نایکی مردانه مدل Revolution 6 مناسب برای دویدن	890000.00	120	کفش ورزشی	f	\N	0.00	0	2026-02-04 00:51:37.383946	2026-02-04 00:51:37.383946
21e47ec4-8357-40ab-99e7-ef6ccb8b7002	روغن موتور 10W40 بهران	روغن موتور 10W40 ایرانی بهران مناسب برای خودروهای داخلی	350000.00	500	خودرو	t	\N	0.00	0	2026-02-04 00:51:37.385246	2026-02-04 00:51:37.385246
fed35a4a-3af9-4b36-be59-1bbde951ddf7	لپ‌تاپ اپل مک‌بوک پرو 13 اینچ	لپ‌تاپ اپل مک‌بوک پرو 13 اینچ با چیپ M2 و 8 گیگ رم	45900000.00	15	لپ‌تاپ	f	12	0.00	0	2026-02-04 00:51:37.386273	2026-02-04 00:51:37.386273
086757bd-e494-4ee6-a8cc-a5cc6b9de67f	گوشی موبایل سامسونگ Galaxy A54	گوشی موبایل سامسونگ مدل Galaxy A54 دو سیم کارت ظرفیت 128 گیگابایت	12990000.00	50	موبایل	f	18	0.00	0	2026-02-04 00:56:04.700288	2026-02-04 00:56:04.700288
09bdbd40-3371-4990-8c89-56b266d1970b	کفش ورزشی نایکی مدل Revolution 6	کفش ورزشی نایکی مردانه مدل Revolution 6 مناسب برای دویدن	890000.00	120	کفش ورزشی	f	\N	0.00	0	2026-02-04 00:56:04.766348	2026-02-04 00:56:04.766348
90e392ce-51a8-4f05-9a1c-d1d4187289e0	روغن موتور 10W40 بهران	روغن موتور 10W40 ایرانی بهران مناسب برای خودروهای داخلی	350000.00	500	خودرو	t	\N	0.00	0	2026-02-04 00:56:04.767646	2026-02-04 00:56:04.767646
fc106e76-9d1a-4ff7-9c1e-75f668466f4f	لپ‌تاپ اپل مک‌بوک پرو 13 اینچ	لپ‌تاپ اپل مک‌بوک پرو 13 اینچ با چیپ M2 و 8 گیگ رم	45900000.00	15	لپ‌تاپ	f	12	0.00	0	2026-02-04 00:56:04.768522	2026-02-04 00:56:04.768522
7e172453-a03a-4f4f-b501-63968d1ba081	یخچال ساید بای ساید سامسونگ	یخچال ساید بای ساید سامسونگ مدل RS68 با ظرفیت 635 لیتر	189000000.00	8	لوازم خانگی	f	24	0.00	0	2026-02-04 00:56:04.769392	2026-02-04 00:56:04.769392
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: macbook
--

COPY public.users (id, phone, email, full_name, password_hash, created_at, updated_at) FROM stdin;
\.


--
-- Name: order_items order_items_pkey; Type: CONSTRAINT; Schema: public; Owner: macbook
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_pkey PRIMARY KEY (id);


--
-- Name: orders orders_pkey; Type: CONSTRAINT; Schema: public; Owner: macbook
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_pkey PRIMARY KEY (id);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: macbook
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- Name: users users_phone_key; Type: CONSTRAINT; Schema: public; Owner: macbook
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_phone_key UNIQUE (phone);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: macbook
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: idx_order_items_order_id; Type: INDEX; Schema: public; Owner: macbook
--

CREATE INDEX idx_order_items_order_id ON public.order_items USING btree (order_id);


--
-- Name: idx_orders_status; Type: INDEX; Schema: public; Owner: macbook
--

CREATE INDEX idx_orders_status ON public.orders USING btree (status);


--
-- Name: idx_orders_user_id; Type: INDEX; Schema: public; Owner: macbook
--

CREATE INDEX idx_orders_user_id ON public.orders USING btree (user_id);


--
-- Name: idx_products_category; Type: INDEX; Schema: public; Owner: macbook
--

CREATE INDEX idx_products_category ON public.products USING btree (category);


--
-- Name: idx_products_price; Type: INDEX; Schema: public; Owner: macbook
--

CREATE INDEX idx_products_price ON public.products USING btree (price);


--
-- Name: order_items order_items_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: macbook
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE CASCADE;


--
-- Name: order_items order_items_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: macbook
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id);


--
-- Name: orders orders_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: macbook
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--

\unrestrict P8vOOpVSSPQ5ur6bCbxbrtpDMiaPwbXfKXJCAGQMiNGOiJr1VO6WNdttMQn9AsE

