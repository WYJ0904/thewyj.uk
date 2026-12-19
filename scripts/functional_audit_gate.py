#!/usr/bin/env python3
"""Keep the user-facing catalog, QA matrix, and browser coverage in lockstep."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
MATRIX_PATH = ROOT / "qa" / "functional-audit.json"


def fail(message: str) -> None:
    raise AssertionError(message)


def tool_catalog_from_source(source: str) -> dict[str, list[str]]:
    start = source.find("const toolRows = {")
    end = source.find("const TOOLS =", start)
    if start < 0 or end < 0:
        fail("js/tools/catalog.js toolRows catalog could not be located")
    catalog: dict[str, list[str]] = {}
    category = ""
    category_pattern = re.compile(r'^\s+(text|file|image|random|temporary):\s*\[$')
    tool_pattern = re.compile(r'^\s+\["([a-z0-9-]+)"\s*,')
    for line in source[start:end].splitlines():
        category_match = category_pattern.match(line)
        if category_match:
            category = category_match.group(1)
            catalog[category] = []
            continue
        tool_match = tool_pattern.match(line)
        if tool_match and category:
            catalog[category].append(tool_match.group(1))
    return catalog


def retired_tools_from_source(source: str) -> list[str]:
    match = re.search(r"const RETIRED_TOOL_IDS = Object\.freeze\(\[(.*?)\]\)", source, re.S)
    if not match:
        fail("js/tools/catalog.js retired tool list could not be located")
    return re.findall(r'"([a-z0-9-]+)"', match.group(1))


def flatten_modes(groups: dict[str, list[str]]) -> set[str]:
    return {
        f"{group}.{value}"
        for group, values in groups.items()
        for value in values
    }


def checkbox_controls_from_source(source: str) -> set[str]:
    return set(
        re.findall(r'<input[^>]*id="([^"]+)"[^>]*type="checkbox"', source)
        + re.findall(r'<input[^>]*type="checkbox"[^>]*id="([^"]+)"', source)
    )


def object_block(source: str, declaration: str, next_declaration: str) -> str:
    start = source.find(declaration)
    end = source.find(next_declaration, start)
    if start < 0 or end < 0:
        fail(f"source block {declaration} could not be located")
    return source[start:end]


def route_manifest_from_source(source: str) -> list[str]:
    match = re.search(r"(?:export\s+)?const APP_ROUTE_MANIFEST = Object\.freeze\(\[(.*?)\]\);", source, re.S)
    if not match:
        fail("application route manifest could not be located")
    return re.findall(r'"([^"\n]+)"', match.group(1))


def workflow_catalog_from_source(source: str) -> dict[str, list[str]]:
    registry_block = object_block(source, "const CAPABILITY_REGISTRY", "const TEMPLATE_DEFINITIONS")
    template_block = object_block(source, "const TEMPLATE_DEFINITIONS", "let bridge")
    status_block = object_block(source, "const STATUS_LABELS", "const CONFIG_SCHEMAS")
    registry = re.findall(r'^\s{4}"([a-z0-9-]+)": capability\(', registry_block, re.M)
    templates = re.findall(r'^\s{6}id: "([a-z0-9-]+)"', template_block, re.M)
    types: set[str] = set()
    for input_values, output_values in re.findall(
        r'capability\("[^"]+",\s*\[([^\]]*)\],\s*\[([^\]]*)\]',
        registry_block,
    ):
        types.update(re.findall(r'"([a-z-]+)"', input_values + output_values))
    statuses = re.findall(r'^\s{4}([a-z]+):\s*"', status_block, re.M)
    return {"registry": registry, "templates": templates, "types": sorted(types), "statuses": statuses}


def main() -> int:
    matrix = json.loads(MATRIX_PATH.read_text(encoding="utf-8"))
    tools_source = "\n".join((ROOT / file).read_text(encoding="utf-8") for file in (
            "tools.js", "js/tools/text-view.js", "js/tools/file-image-view.js", "js/tools/random-view.js",
        ))
    tool_catalog_source = (ROOT / "js" / "tools" / "catalog.js").read_text(encoding="utf-8")
    app_source = "\n".join((ROOT / file).read_text(encoding="utf-8") for file in (
        "app.js", "js/membership/checkout.js", "js/admin/console.js",
        "js/core/public-trial.js", "js/core/product-feedback.js", "js/core/release-notes.js",
    ))
    router_source = (ROOT / "js" / "core" / "router.js").read_text(encoding="utf-8")
    html_source = (ROOT / "index.html").read_text(encoding="utf-8")
    workflow_source = "\n".join((ROOT / file).read_text(encoding="utf-8") for file in (
        "js/tools/workflow-schema.js", "workflows.js", "js/tools/workflow-runner.js",
        "js/tools/workflow-edges.js", "js/tools/workflow-input.js", "js/tools/workflow-output.js",
    ))
    app_test_source = (ROOT / "local-backend" / "test_app_browser.mjs").read_text(encoding="utf-8")
    tool_test_source = (ROOT / "local-backend" / "test_tools_browser.mjs").read_text(encoding="utf-8")

    actual_catalog = tool_catalog_from_source(tool_catalog_source)
    expected_catalog = matrix.get("tool_catalog", {})
    if actual_catalog != expected_catalog:
        fail(
            "tool catalog differs from qa/functional-audit.json\n"
            f"source={json.dumps(actual_catalog, ensure_ascii=False, sort_keys=True)}\n"
            f"matrix={json.dumps(expected_catalog, ensure_ascii=False, sort_keys=True)}"
        )
    all_ids = [tool_id for ids in actual_catalog.values() for tool_id in ids]
    # Task 24.1: the catalog gained the canonical "file-transfer" entry (the
    # retired legacy temporary-file share is excluded from the visible catalog).
    if len(all_ids) != 104 or len(set(all_ids)) != 104:
        fail(f"expected 104 unique tools, found {len(all_ids)} entries / {len(set(all_ids))} unique")

    actual_retired = retired_tools_from_source(tool_catalog_source)
    expected_retired = matrix.get("retired_tools", [])
    if actual_retired != expected_retired:
        fail(
            "retired tool list differs from qa/functional-audit.json\n"
            f"source={actual_retired}\nmatrix={expected_retired}"
        )
    for tool_id in actual_retired:
        if tool_id not in all_ids:
            fail(f"retired tool {tool_id} is not part of the source catalog")
        if f"openTool({json.dumps(tool_id)})" not in tool_test_source:
            fail(f"retired tool {tool_id} is no longer exercised for compatibility in the browser matrix")
    # The retired entries must disappear from the visible catalog, and the
    # replacement file transfer entry must be wired, not just documented.
    for required in (
        "export const CATALOG_TOOLS = Object.freeze(TOOLS.filter(",
        "export const CATALOG_TOOL_MAP = new Map(",
    ):
        if required not in tool_catalog_source:
            fail(f"tool catalog compatibility split is incomplete: missing {required}")
    if "searchTools(query, currentCategory)" not in tools_source:
        fail("toolbox search no longer uses the visible catalog")
    if "CATALOG_TOOLS.filter((tool) => tool.category === category.id)" not in tools_source:
        fail("toolbox category counts no longer use the visible catalog")
    if 'id="toolsTransferBtn"' not in html_source:
        fail("toolbox has no file transfer replacement entry")
    if "toolsTransferBtn" not in app_source or "showTransfer(true)" not in app_source:
        fail("toolbox file transfer replacement entry is not wired to /transfer")

    actual_flows = re.findall(r'await check\("([^"]+)"', app_test_source)
    expected_flows = matrix.get("browser_flows", [])
    if actual_flows != expected_flows:
        fail("application browser flow list differs from the QA matrix")

    expected_workflow_flows = set(matrix.get("workflow_flows", []))
    declared_workflow_flows = set(re.findall(r'coverWorkflow\("([^"]+)"\)', tool_test_source))
    if declared_workflow_flows != expected_workflow_flows:
        missing = sorted(expected_workflow_flows - declared_workflow_flows)
        extra = sorted(declared_workflow_flows - expected_workflow_flows)
        fail(f"workflow browser coverage differs; missing={missing}, extra={extra}")

    workflow_catalog = workflow_catalog_from_source(workflow_source)
    expected_workflow_catalog = matrix.get("workflow_capabilities", {})
    for key in ("registry", "templates", "statuses"):
        if workflow_catalog[key] != expected_workflow_catalog.get(key, []):
            fail(f"workflow {key} differs from the QA matrix")
    if set(workflow_catalog["types"]) != set(expected_workflow_catalog.get("types", [])):
        fail("workflow type registry differs from the QA matrix")

    expected_tool_modes = flatten_modes(matrix.get("tool_modes", {}))
    declared_tool_modes = set(re.findall(r'coverMode\("([^"]+)"\)', tool_test_source))
    if declared_tool_modes != expected_tool_modes:
        missing = sorted(expected_tool_modes - declared_tool_modes)
        extra = sorted(declared_tool_modes - expected_tool_modes)
        fail(f"tool mode coverage differs; missing={missing}, extra={extra}")

    expected_checkbox_controls = set(matrix.get("tool_checkbox_controls", []))
    actual_checkbox_controls = checkbox_controls_from_source(tools_source)
    if actual_checkbox_controls != expected_checkbox_controls:
        missing = sorted(actual_checkbox_controls - expected_checkbox_controls)
        stale = sorted(expected_checkbox_controls - actual_checkbox_controls)
        fail(f"tool checkbox coverage differs; missing={missing}, stale={stale}")
    for control_id in expected_checkbox_controls:
        if f'"#{control_id}"' not in tool_test_source:
            fail(f"tool checkbox #{control_id} is not exercised by the browser matrix")

    direct_options = {
        value for value in re.findall(r'<option value="([^"]+)"', tools_source)
        if value != "${value}"
    }
    option_block_match = re.search(r"const options = \{(.+?)\n\s*\};\n\s*const optionHtml", tools_source, re.S)
    generated_options = set(re.findall(r'\[\[?"([^"]+)"\s*,', option_block_match.group(1))) if option_block_match else set()
    represented_option_values = {value for values in matrix.get("tool_modes", {}).values() for value in values}
    unrepresented_options = sorted((direct_options | generated_options) - represented_option_values)
    if unrepresented_options:
        fail(f"tool select options absent from the QA mode matrix: {unrepresented_options}")

    source_routes = route_manifest_from_source(router_source)
    expected_routes = [route["path"] for route in matrix.get("routes", [])]
    if source_routes != expected_routes:
        fail(f"source route manifest and QA routes differ; source={source_routes}, matrix={expected_routes}")

    route_source = app_source + "\n" + tools_source + "\n" + workflow_source
    for route in matrix.get("routes", []):
        path = route["path"]
        anchor = path.split("/:", 1)[0]
        static_segments = [segment for segment in path.split("/") if segment and not segment.startswith(":")]
        represented = (
            anchor in route_source
            or f'href="{anchor}"' in html_source
            or all(segment in route_source for segment in static_segments)
        )
        if not represented:
            fail(f"route {path} is absent from application routing")

    mode_source = app_source + "\n" + html_source + "\n" + tools_source
    for group, values in matrix.get("application_modes", {}).items():
        for value in values:
            if value not in mode_source:
                fail(f"application mode {group}.{value} is absent from source")

    markdown = (ROOT / "qa" / "FULL_FUNCTIONAL_AUDIT.md").read_text(encoding="utf-8")
    for tool_id in all_ids:
        if f"`{tool_id}`" not in markdown:
            fail(f"{tool_id} is absent from FULL_FUNCTIONAL_AUDIT.md")

    print(
        "Functional audit gate passed: "
        f"{len(matrix['routes'])} routes, {len(actual_flows)} app flows, "
        f"{len(all_ids)} tools, {len(expected_tool_modes)} tool modes, "
        f"{len(expected_checkbox_controls)} checkbox controls, "
        f"{len(workflow_catalog['registry'])} workflow capabilities and "
        f"{len(expected_workflow_flows)} workflow flows."
    )
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (AssertionError, KeyError, ValueError) as error:
        print(f"Functional audit gate failed: {error}", file=sys.stderr)
        raise SystemExit(1)
