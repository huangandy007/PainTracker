package tag

import (
	"fmt"
	"regexp"
	"sort"
	"strings"
)

// namePattern: must start with #, only allowed chars, max 100 chars, no trailing /
var namePattern = regexp.MustCompile(`^#[a-zA-Z0-9一-鿿/_.\-]{0,99}$`)

// ValidateName checks the tag name against naming rules.
// Returns nil if valid, or an error with a Chinese message if invalid.
func ValidateName(name string) error {
	if name == "" {
		return fmt.Errorf("标签名不能为空")
	}
	if !strings.HasPrefix(name, "#") {
		return fmt.Errorf("标签必须以 # 开头")
	}
	if strings.HasSuffix(name, "/") {
		return fmt.Errorf("标签名不能以 / 结尾")
	}
	if len(name) < 2 {
		return fmt.Errorf("标签名至少需要 # 后面有一个字符")
	}
	if len(name) > 100 {
		return fmt.Errorf("标签名不能超过 100 个字符")
	}
	if !namePattern.MatchString(name) {
		return fmt.Errorf("标签名只能包含中文、字母、数字、/、_、-、.")
	}
	return nil
}

// Service contains tag business logic.
type Service struct {
	store *Store
}

// NewService creates a new tag Service.
func NewService(store *Store) *Service {
	return &Service{store: store}
}

// CreateTag validates and creates a new tag.
func (s *Service) CreateTag(name string) (*CreateTagResponse, error) {
	if err := ValidateName(name); err != nil {
		return nil, err
	}

	// Check duplicate
	existing, _ := s.store.GetByName(name)
	if existing != nil {
		return nil, fmt.Errorf("标签已存在")
	}

	if err := s.store.Create(name); err != nil {
		return nil, fmt.Errorf("创建标签失败: %w", err)
	}

	tag, err := s.store.GetByName(name)
	if err != nil {
		return nil, fmt.Errorf("获取新建标签失败: %w", err)
	}

	return &CreateTagResponse{
		Name:      tag.Name,
		CreatedAt: tag.CreatedAt,
	}, nil
}

// GetTagTree returns the full tag hierarchy with pain counts.
func (s *Service) GetTagTree() (*TagsResponse, error) {
	counts, err := s.store.CountByTag()
	if err != nil {
		return nil, fmt.Errorf("获取标签计数失败: %w", err)
	}

	tags, err := s.store.ListAll()
	if err != nil {
		return nil, fmt.Errorf("获取标签列表失败: %w", err)
	}

	// Build tree from flat list.
	root := buildTree(tags, counts)
	return &TagsResponse{Tags: root}, nil
}

// buildTree converts a flat tag list into a sorted tree structure.
func buildTree(tags []Tag, counts map[string]int) []*TagTreeNode {
	// Group by parent.
	childrenMap := make(map[string][]*TagTreeNode)
	topLevel := make([]*TagTreeNode, 0)

	for _, t := range tags {
		count := counts[t.Name]
		node := &TagTreeNode{
			Name:      t.Name,
			PainCount: count,
			Children:  []*TagTreeNode{},
		}

		lastSlash := strings.LastIndex(t.Name, "/")
		if lastSlash > 0 {
			parent := t.Name[:lastSlash]
			childrenMap[parent] = append(childrenMap[parent], node)
		} else {
			topLevel = append(topLevel, node)
		}
	}

	// Recursively attach children.
	var attach func(nodes []*TagTreeNode)
	attach = func(nodes []*TagTreeNode) {
		for _, n := range nodes {
			if children, ok := childrenMap[n.Name]; ok {
				n.Children = children
				attach(children)
			}
			// Sort children by painCount descending.
			sort.Slice(n.Children, func(i, j int) bool {
				return n.Children[i].PainCount > n.Children[j].PainCount
			})
		}
	}
	attach(topLevel)

	// Sort top level by painCount descending.
	sort.Slice(topLevel, func(i, j int) bool {
		return topLevel[i].PainCount > topLevel[j].PainCount
	})

	return topLevel
}

// RenameTag renames a tag and cascades to all associated pains and child tags.
func (s *Service) RenameTag(oldName, newName string) (*RenameTagResponse, error) {
	if err := ValidateName(newName); err != nil {
		return nil, err
	}

	// Check source exists
	if _, err := s.store.GetByName(oldName); err != nil {
		return nil, fmt.Errorf("标签不存在")
	}

	// Check target doesn't already exist
	existing, _ := s.store.GetByName(newName)
	if existing != nil && newName != oldName {
		return nil, fmt.Errorf("标签已存在")
	}

	// Rename the tag itself
	if err := s.store.UpdateName(oldName, newName); err != nil {
		return nil, fmt.Errorf("重命名标签失败: %w", err)
	}

	// Update all pain references
	affected, err := s.store.UpdatePainTags(oldName, newName)
	if err != nil {
		return nil, fmt.Errorf("更新痛点标签引用失败: %w", err)
	}

	// Cascade rename child tags
	childAffected, err := s.store.UpdateChildTags(oldName, newName)
	if err != nil {
		return nil, fmt.Errorf("更新子标签失败: %w", err)
	}
	affected += childAffected

	return &RenameTagResponse{
		OldName:       oldName,
		NewName:       newName,
		AffectedPains: affected,
	}, nil
}

// MergeTag merges source tag into target tag.
func (s *Service) MergeTag(source, target string) (*MergeTagResponse, error) {
	// Validate both exist
	if _, err := s.store.GetByName(source); err != nil {
		return nil, fmt.Errorf("标签不存在")
	}
	if _, err := s.store.GetByName(target); err != nil {
		return nil, fmt.Errorf("标签不存在")
	}

	// Cycle detection: target must NOT be a child of source
	if strings.HasPrefix(target, source+"/") {
		return nil, fmt.Errorf("不能合并到自己的子标签")
	}

	// Update all pain references from source → target
	affected, err := s.store.UpdatePainTags(source, target)
	if err != nil {
		return nil, fmt.Errorf("合并标签失败: %w", err)
	}

	// Cascade child tags: rename #source/xxx → #target/xxx
	childAffected, err := s.store.UpdateChildTags(source, target)
	if err != nil {
		return nil, fmt.Errorf("合并子标签失败: %w", err)
	}
	affected += childAffected

	// Delete source tag
	if err := s.store.Delete(source); err != nil {
		return nil, fmt.Errorf("删除源标签失败: %w", err)
	}

	return &MergeTagResponse{
		Source:        source,
		Target:        target,
		AffectedPains: affected,
		SourceDeleted: true,
	}, nil
}

// DeleteTag deletes a tag, removing all pain references.
// Refuses to delete if the tag has children.
func (s *Service) DeleteTag(name string) (*DeleteTagResponse, error) {
	// Check exists
	if _, err := s.store.GetByName(name); err != nil {
		return nil, fmt.Errorf("标签不存在")
	}

	// Block deletion if has children
	hasChildren, err := s.store.HasChildren(name)
	if err != nil {
		return nil, fmt.Errorf("检查子标签失败: %w", err)
	}
	if hasChildren {
		return nil, fmt.Errorf("该标签下有子标签，请先删除或移走子标签后再删除此标签")
	}

	// Remove tag from all associated pains
	affected, err := s.store.RemoveTagFromAllPains(name)
	if err != nil {
		return nil, fmt.Errorf("移除痛点标签引用失败: %w", err)
	}

	// Delete the tag itself
	if err := s.store.Delete(name); err != nil {
		return nil, fmt.Errorf("删除标签失败: %w", err)
	}

	return &DeleteTagResponse{
		Name:          name,
		Deleted:       true,
		AffectedPains: affected,
	}, nil
}
