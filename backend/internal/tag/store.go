package tag

import (
	"encoding/json"
	"fmt"

	"paintracker/internal/db"
)

// Store handles persistence for tags.
type Store struct {
	db *db.DB
}

// NewStore creates a new tag Store.
func NewStore(database *db.DB) *Store {
	return &Store{db: database}
}

// Create inserts a new tag. Returns an error if the name already exists.
func (s *Store) Create(name string) error {
	_, err := s.db.Conn.Exec(
		`INSERT INTO tags (name) VALUES (?)`,
		name,
	)
	if err != nil {
		return fmt.Errorf("create tag: %w", err)
	}
	return nil
}

// GetByName returns a tag by name, or sql.ErrNoRows if not found.
func (s *Store) GetByName(name string) (*Tag, error) {
	row := s.db.Conn.QueryRow(
		`SELECT name, created_at, updated_at FROM tags WHERE name = ?`,
		name,
	)
	var t Tag
	if err := row.Scan(&t.Name, &t.CreatedAt, &t.UpdatedAt); err != nil {
		return nil, err
	}
	return &t, nil
}

// ListAll returns all tags sorted by name (for tree building).
func (s *Store) ListAll() ([]Tag, error) {
	rows, err := s.db.Conn.Query(
		`SELECT name, created_at, updated_at FROM tags ORDER BY name`,
	)
	if err != nil {
		return nil, fmt.Errorf("list tags: %w", err)
	}
	defer rows.Close()

	var tags []Tag
	for rows.Next() {
		var t Tag
		if err := rows.Scan(&t.Name, &t.CreatedAt, &t.UpdatedAt); err != nil {
			return nil, fmt.Errorf("scan tag: %w", err)
		}
		tags = append(tags, t)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate tags: %w", err)
	}
	return tags, nil
}

// Delete removes a tag by name.
func (s *Store) Delete(name string) error {
	_, err := s.db.Conn.Exec(`DELETE FROM tags WHERE name = ?`, name)
	if err != nil {
		return fmt.Errorf("delete tag: %w", err)
	}
	return nil
}

// UpdateName renames a tag (oldName → newName).
func (s *Store) UpdateName(oldName, newName string) error {
	_, err := s.db.Conn.Exec(
		`UPDATE tags SET name = ?, updated_at = datetime('now') WHERE name = ?`,
		newName, oldName,
	)
	if err != nil {
		return fmt.Errorf("rename tag: %w", err)
	}
	return nil
}

// CountByTag returns pain point counts grouped by tag name.
// Returns a map of tag name → count.
func (s *Store) CountByTag() (map[string]int, error) {
	tags, err := s.ListAll()
	if err != nil {
		return nil, err
	}

	counts := make(map[string]int, len(tags))
	for _, t := range tags {
		var count int
		// Count pain_points whose tags JSON array contains the tag name.
		// Use LIKE to match within the JSON array.
		err := s.db.Conn.QueryRow(
			`SELECT COUNT(*) FROM pain_points WHERE tags LIKE ?`,
			`%"`+t.Name+`"%`,
		).Scan(&count)
		if err != nil {
			return nil, fmt.Errorf("count tag %s: %w", t.Name, err)
		}
		counts[t.Name] = count
	}
	return counts, nil
}

// ListByNames returns the tags whose names are in the given set.
func (s *Store) ListByNames(names []string) ([]Tag, error) {
	if len(names) == 0 {
		return []Tag{}, nil
	}

	// Build IN clause with placeholders.
	placeholders := ""
	args := make([]interface{}, len(names))
	for i, n := range names {
		if i > 0 {
			placeholders += ", "
		}
		placeholders += "?"
		args[i] = n
	}

	rows, err := s.db.Conn.Query(
		`SELECT name, created_at, updated_at FROM tags WHERE name IN (`+placeholders+`)`,
		args...,
	)
	if err != nil {
		return nil, fmt.Errorf("list tags by names: %w", err)
	}
	defer rows.Close()

	var tags []Tag
	for rows.Next() {
		var t Tag
		if err := rows.Scan(&t.Name, &t.CreatedAt, &t.UpdatedAt); err != nil {
			return nil, fmt.Errorf("scan tag: %w", err)
		}
		tags = append(tags, t)
	}
	return tags, rows.Err()
}

// UpdatePainTags replaces oldTag with newTag in all pain_points that have it.
// Returns the number of affected rows.
func (s *Store) UpdatePainTags(oldTag, newTag string) (int, error) {
	rows, err := s.db.Conn.Query(
		`SELECT id, tags FROM pain_points WHERE tags LIKE ?`,
		`%"`+oldTag+`"%`,
	)
	if err != nil {
		return 0, fmt.Errorf("find pains with tag %s: %w", oldTag, err)
	}

	// Collect first to avoid SQLITE_BUSY during nested writes
	type row struct {
		id   string
		tags string
	}
	var items []row
	for rows.Next() {
		var r row
		if err := rows.Scan(&r.id, &r.tags); err != nil {
			rows.Close()
			return 0, fmt.Errorf("scan pain: %w", err)
		}
		items = append(items, r)
	}
	rows.Close()

	affected := 0
	for _, item := range items {
		var tagList []string
		if err := json.Unmarshal([]byte(item.tags), &tagList); err != nil {
			continue
		}
		replaced := false
		for i, t := range tagList {
			if t == oldTag {
				tagList[i] = newTag
				replaced = true
			}
		}
		if !replaced {
			continue
		}
		newJSON, err := json.Marshal(tagList)
		if err != nil {
			continue
		}
		if _, err := s.db.Conn.Exec(
			`UPDATE pain_points SET tags = ? WHERE id = ?`,
			string(newJSON), item.id,
		); err != nil {
			return affected, fmt.Errorf("update pain tags: %w", err)
		}
		affected++
	}
	return affected, nil
}

// RemoveTagFromAllPains removes a tag from all pain_points that reference it.
// Returns the number of affected rows.
func (s *Store) RemoveTagFromAllPains(tagName string) (int, error) {
	rows, err := s.db.Conn.Query(
		`SELECT id, tags FROM pain_points WHERE tags LIKE ?`,
		`%"`+tagName+`"%`,
	)
	if err != nil {
		return 0, fmt.Errorf("find pains with tag %s: %w", tagName, err)
	}
	type row struct{ id, tags string }
	var items []row
	for rows.Next() {
		var r row
		if err := rows.Scan(&r.id, &r.tags); err != nil {
			rows.Close()
			return 0, fmt.Errorf("scan pain: %w", err)
		}
		items = append(items, r)
	}
	rows.Close()

	affected := 0
	for _, item := range items {
		var tagList []string
		if err := json.Unmarshal([]byte(item.tags), &tagList); err != nil {
			continue
		}
		newList := make([]string, 0, len(tagList))
		for _, t := range tagList {
			if t != tagName {
				newList = append(newList, t)
			}
		}
		newJSON, err := json.Marshal(newList)
		if err != nil {
			continue
		}
		if _, err := s.db.Conn.Exec(
			`UPDATE pain_points SET tags = ? WHERE id = ?`,
			string(newJSON), item.id,
		); err != nil {
			return affected, fmt.Errorf("remove tag from pain: %w", err)
		}
		affected++
	}
	return affected, nil
}

// SyncTags ensures all given tag names exist in the tags table.
// Uses INSERT OR IGNORE so existing tags are not affected.
func (s *Store) SyncTags(names []string) error {
	for _, name := range names {
		if name == "" {
			continue
		}
		_, err := s.db.Conn.Exec(
			`INSERT OR IGNORE INTO tags (name) VALUES (?)`,
			name,
		)
		if err != nil {
			return fmt.Errorf("sync tag %s: %w", name, err)
		}
	}
	return nil
}

// HasChildren checks if a tag has any child tags.
func (s *Store) HasChildren(name string) (bool, error) {
	var count int
	err := s.db.Conn.QueryRow(
		`SELECT COUNT(*) FROM tags WHERE name LIKE ? || '/%'`,
		name,
	).Scan(&count)
	if err != nil {
		return false, fmt.Errorf("check children of %s: %w", name, err)
	}
	return count > 0, nil
}

// UpdateChildTags renames child tags when a parent is renamed.
// E.g., renaming #数据 → #数据治理 causes #数据/口径 → #数据治理/口径
func (s *Store) UpdateChildTags(oldPrefix, newPrefix string) (int, error) {
	childPattern := oldPrefix + "/%"
	rows, err := s.db.Conn.Query(
		`SELECT name FROM tags WHERE name LIKE ?`,
		childPattern,
	)
	if err != nil {
		return 0, fmt.Errorf("find children of %s: %w", oldPrefix, err)
	}

	// Collect first to avoid SQLITE_BUSY during nested writes
	var childNames []string
	for rows.Next() {
		var name string
		if err := rows.Scan(&name); err != nil {
			rows.Close()
			return 0, fmt.Errorf("scan child: %w", err)
		}
		childNames = append(childNames, name)
	}
	rows.Close()

	affected := 0
	for _, childName := range childNames {
		newChildName := newPrefix + childName[len(oldPrefix):]
		if err := s.UpdateName(childName, newChildName); err != nil {
			return affected, fmt.Errorf("rename child tag %s: %w", childName, err)
		}
		if _, err := s.UpdatePainTags(childName, newChildName); err != nil {
			return affected, fmt.Errorf("update child pain tags %s: %w", childName, err)
		}
		affected++
	}
	return affected, nil
}
