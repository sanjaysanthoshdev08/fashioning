package com.fashioning.user;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

/** Data access for the users table. */
@Repository
public class UserStore {

    private static final String COLUMNS = "id, email, password_hash, display_name, role, created_at";

    private static final RowMapper<User> ROW_MAPPER = UserStore::mapRow;

    private final JdbcTemplate jdbc;

    public UserStore(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Inserts a user; throws DuplicateKeyException if the email is already taken. */
    public User create(String email, String passwordHash, String displayName, Role role) {
        return jdbc.queryForObject(
                "INSERT INTO users (email, password_hash, display_name, role) VALUES (?, ?, ?, ?) RETURNING " + COLUMNS,
                ROW_MAPPER, email, passwordHash, displayName, role.name());
    }

    public Optional<User> findByEmail(String email) {
        return jdbc.query("SELECT " + COLUMNS + " FROM users WHERE lower(email) = lower(?)", ROW_MAPPER, email)
                .stream().findFirst();
    }

    public Optional<User> findById(UUID id) {
        return jdbc.query("SELECT " + COLUMNS + " FROM users WHERE id = ?", ROW_MAPPER, id)
                .stream().findFirst();
    }

    public void updatePassword(UUID id, String passwordHash) {
        jdbc.update("UPDATE users SET password_hash = ?, updated_at = now() WHERE id = ?", passwordHash, id);
    }

    private static User mapRow(ResultSet rs, int rowNum) throws SQLException {
        return new User(
                rs.getObject("id", UUID.class),
                rs.getString("email"),
                rs.getString("password_hash"),
                rs.getString("display_name"),
                Role.valueOf(rs.getString("role")),
                rs.getObject("created_at", OffsetDateTime.class).toInstant());
    }
}
