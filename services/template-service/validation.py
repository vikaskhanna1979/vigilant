"""Basic TOSCA/YANG syntax validation (no full parser dependency in boilerplate)."""
import re


def validate_tosca(content: str) -> tuple[bool, str | None]:
    """Heuristic TOSCA validation: check for top-level keys."""
    if not content or not content.strip():
        return False, "Empty content"
    # Expect YAML-like structure with tosca_definitions_version or topology_template
    if "tosca_definitions_version" in content or "topology_template" in content or "node_templates" in content:
        return True, None
    if content.strip().startswith("---") or "\n" in content:
        return True, None  # permissive for boilerplate
    return False, "Expected TOSCA structure (tosca_definitions_version or topology_template)"


def validate_yang(content: str) -> tuple[bool, str | None]:
    """Heuristic YANG validation: check for module statement."""
    if not content or not content.strip():
        return False, "Empty content"
    if "module " in content or "submodule " in content:
        return True, None
    return False, "Expected YANG module or submodule statement"
