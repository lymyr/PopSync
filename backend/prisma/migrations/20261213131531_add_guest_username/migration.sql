CREATE SEQUENCE IF NOT EXISTS guest_username_sequence AS smallint
    INCREMENT BY 1
    MINVALUE 1 MAXVALUE 9999
    CYCLE
    OWNED BY "user".username