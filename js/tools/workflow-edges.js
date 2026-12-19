export function createWorkflowEdges(host) {
  const {
    root, wfText, byId, validateStepSequence, selectedWorkflow, isMobileCanvas, uiIconSvg,
    syncNodeTraceGeometry, openNodePicker,
  } = host;
  let edgeSyncRaf = 0;
  let edgeSyncUntil = 0;

  const SVG_NS = "http://www.w3.org/2000/svg";

  function computeBezierEdge(x1, y1, x2, y2, vertical) {
    const c = 0.28;
    if (vertical) {
      const dy = y2 - y1;
      const offset = dy >= 0 ? Math.max(22, 0.5 * dy) : c * 25 * Math.sqrt(-dy);
      const cy1 = y1 + offset;
      const cy2 = y2 - offset;
      const mx = x1 * 0.5 + x2 * 0.5;
      const my = y1 * 0.125 + cy1 * 0.375 + cy2 * 0.375 + y2 * 0.125;
      return { path: `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${x1.toFixed(1)} ${cy1.toFixed(1)}, ${x2.toFixed(1)} ${cy2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`, mx, my };
    }
    const dx = x2 - x1;
    const offset = dx >= 0 ? Math.max(26, 0.5 * dx) : c * 25 * Math.sqrt(-dx);
    const cx1 = x1 + offset;
    const cx2 = x2 - offset;
    const mx = x1 * 0.125 + cx1 * 0.375 + cx2 * 0.375 + x2 * 0.125;
    const my = y1 * 0.5 + y2 * 0.5;
    return { path: `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${cx1.toFixed(1)} ${y1.toFixed(1)}, ${cx2.toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`, mx, my };
  }

  function ensureEdgeSvgDefs(svg) {
    let defs = svg.querySelector(":scope > defs");
    if (!defs) {
      defs = document.createElementNS(SVG_NS, "defs");
      defs.innerHTML = `<marker id="wf-arrow-idle" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="currentColor"/></marker>`;
      svg.prepend(defs);
    }
    return defs;
  }

  function ensureEdgeGradient(defs, edgeId, x1, y1, x2, y2) {
    const safeId = `wf-grad-${String(edgeId).replace(/[^a-zA-Z0-9_-]/g, "_")}`;
    let grad = defs.querySelector(`#${safeId}`);
    if (!grad) {
      grad = document.createElementNS(SVG_NS, "linearGradient");
      grad.setAttribute("id", safeId);
      grad.setAttribute("gradientUnits", "userSpaceOnUse");
      grad.innerHTML = `<stop offset="0%" stop-color="var(--wf-exec-flow)" stop-opacity="0.2"/><stop offset="65%" stop-color="var(--wf-exec-flow)" stop-opacity="0.88"/><stop offset="100%" stop-color="var(--wf-exec-flow-head)" stop-opacity="1"/>`;
      defs.appendChild(grad);
    }
    const dx = Math.abs(x2 - x1);
    const dy = Math.abs(y2 - y1);
    grad.setAttribute("x1", x1.toFixed(1));
    grad.setAttribute("y1", y1.toFixed(1));
    grad.setAttribute("x2", (dx < 1 && dy < 1 ? x2 + 1 : x2).toFixed(1));
    grad.setAttribute("y2", (dy < 1 && dx < 1 ? y2 + 1 : y2).toFixed(1));
    return `url(#${safeId})`;
  }

  function upsertEdgeGroup(svg, defs, spec) {
    let group = svg.querySelector(`[data-edge-id="${spec.edgeId}"]`);
    if (!group) {
      group = document.createElementNS(SVG_NS, "g");
      group.classList.add("wf-edge-group");
      group.dataset.edgeId = spec.edgeId;
      const hit = document.createElementNS(SVG_NS, "path");
      hit.setAttribute("class", "wf-edge-hit");
      hit.setAttribute("fill", "none");
      hit.setAttribute("stroke", "transparent");
      hit.setAttribute("stroke-width", "14");
      const base = document.createElementNS(SVG_NS, "path");
      base.setAttribute("class", "wf-edge-base");
      base.setAttribute("fill", "none");
      base.setAttribute("stroke", "currentColor");
      base.setAttribute("stroke-width", "2");
      if (!spec.isExit) base.setAttribute("marker-end", "url(#wf-arrow-idle)");
      const pulse = document.createElementNS(SVG_NS, "path");
      pulse.setAttribute("class", "wf-edge-pulse");
      pulse.setAttribute("fill", "none");
      pulse.setAttribute("opacity", "0");
      pulse.setAttribute("pathLength", "100");
      pulse.setAttribute("stroke-dasharray", "30 70");
      group.append(hit, base, pulse);
      svg.appendChild(group);
    }
    group.classList.toggle("wf-edge-entry", Boolean(spec.isEntry));
    group.classList.toggle("wf-edge-exit", Boolean(spec.isExit));
    group.dataset.edgeState = spec.edgeState;
    group.dataset.edgeValid = String(spec.edgeValid);
    const gradUrl = ensureEdgeGradient(defs, spec.edgeId, spec.x1, spec.y1, spec.x2, spec.y2);
    const hit = group.querySelector(".wf-edge-hit");
    const base = group.querySelector(".wf-edge-base");
    const pulse = group.querySelector(".wf-edge-pulse");
    if (hit) hit.setAttribute("d", spec.path);
    if (base) base.setAttribute("d", spec.path);
    if (pulse) {
      pulse.setAttribute("d", spec.path);
      pulse.setAttribute("stroke", gradUrl);
    }
  }

  function syncCanvasEdges({ orderedStepIds = null, candidateSteps = null } = {}) {
    const stage = byId("workflowCanvasStage");
    const svg = byId("workflowCanvasEdges");
    const inserts = byId("workflowEdgeInserts");
    const list = byId("workflowStepList");
    const workflow = selectedWorkflow();
    if (!stage || !svg || !inserts || !list || !workflow || host.viewMode !== "editor") return;

    const rawNodes = [...list.querySelectorAll(":scope > li.wf-node")];
    const nodeById = new Map(rawNodes.map((n) => [n.dataset.stepId, n]));
    const nodes = Array.isArray(orderedStepIds)
      ? orderedStepIds.map((id) => nodeById.get(id)).filter(Boolean)
      : rawNodes;
    nodes.forEach((n) => syncNodeTraceGeometry(n));

    const stageRect = stage.getBoundingClientRect();
    const zoom = isMobileCanvas() ? 1 : (host.canvasViewport.zoom || 1);
    const w = Math.max(stage.scrollWidth, Math.round(stageRect.width / zoom), 100);
    const h = Math.max(stage.scrollHeight, Math.round(stageRect.height / zoom), 100);
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.setAttribute("width", String(w));
    svg.setAttribute("height", String(h));

    if (!nodes.length) {
      svg.querySelectorAll("[data-edge-id]").forEach((el) => el.remove());
      inserts.innerHTML = "";
      return;
    }

    const stepsSeq = Array.isArray(candidateSteps) ? candidateSteps : workflow.steps;
    const stepById = new Map(stepsSeq.map((s) => [s.id, s]));
    const vertical = isMobileCanvas();
    const statusById = new Map(host.lastStatuses.map((s) => [s.id, s]));
    const defs = ensureEdgeSvgDefs(svg);
    const desiredIds = new Set();
    const insertButtons = [];

    const firstNode = nodes[0];
    const firstStep = stepById.get(firstNode.dataset.stepId);
    const firstStatus = statusById.get(firstStep?.id)?.status || "waiting";
    const firstIn = firstNode.querySelector('[data-port="in"]') || firstNode;
    const firstRect = firstIn.getBoundingClientRect();
    const inX = (firstRect.left + firstRect.width / 2 - stageRect.left) / zoom;
    const inY = (firstRect.top + firstRect.height / 2 - stageRect.top) / zoom;
    const entryStartX = vertical ? inX : inX - 44;
    const entryStartY = vertical ? inY - 34 : inY;
    const entryEdge = computeBezierEdge(entryStartX, entryStartY, inX, inY, vertical);
    desiredIds.add("__entry__");
    upsertEdgeGroup(svg, defs, {
      edgeId: "__entry__",
      isEntry: true,
      isExit: false,
      x1: entryStartX,
      y1: entryStartY,
      x2: inX,
      y2: inY,
      path: entryEdge.path,
      edgeState: firstStatus === "running" ? "running" : firstStatus === "success" ? "success" : firstStatus === "failed" ? "failed" : "idle",
      edgeValid: true,
    });

    for (let i = 0; i < nodes.length - 1; i += 1) {
      const fromNode = nodes[i];
      const toNode = nodes[i + 1];
      const fromId = fromNode.dataset.stepId;
      const toId = toNode.dataset.stepId;
      const outPort = fromNode.querySelector('[data-port="out"]') || fromNode;
      const inPort = toNode.querySelector('[data-port="in"]') || toNode;
      const outRect = outPort.getBoundingClientRect();
      const inRect = inPort.getBoundingClientRect();
      const x1 = (outRect.left + outRect.width / 2 - stageRect.left) / zoom;
      const y1 = (outRect.top + outRect.height / 2 - stageRect.top) / zoom;
      const x2 = (inRect.left + inRect.width / 2 - stageRect.left) / zoom;
      const y2 = (inRect.top + inRect.height / 2 - stageRect.top) / zoom;

      const { path, mx, my } = computeBezierEdge(x1, y1, x2, y2, vertical);
      const fromStep = stepById.get(fromId);
      const toStep = stepById.get(toId);
      const fromStatus = statusById.get(fromId)?.status || "waiting";
      const toStatus = statusById.get(toId)?.status || "waiting";
      let edgeState = "idle";
      if (toStatus === "running" && (fromStatus === "success" || fromStatus === "skipped")) edgeState = "running";
      else if (fromStatus === "failed" || toStatus === "failed") edgeState = "failed";
      else if (fromStatus === "success" && toStatus === "success") edgeState = "success";
      else if (fromStatus === "skipped" || toStatus === "skipped") edgeState = "skipped";
      else if (fromStatus === "cancelled" || toStatus === "cancelled") edgeState = "cancelled";

      let edgeValid = true;
      try { validateStepSequence([fromStep, toStep].filter((s) => s && s.enabled)); } catch (_) { edgeValid = false; }
      if (!edgeValid) edgeState = "invalid";

      const edgeId = `${fromId}__${toId}`;
      desiredIds.add(edgeId);
      upsertEdgeGroup(svg, defs, {
        edgeId,
        isEntry: false,
        isExit: false,
        x1,
        y1,
        x2,
        y2,
        path,
        edgeState,
        edgeValid,
      });

      insertButtons.push({ index: i + 1, mx, my });
    }

    const lastNode = nodes[nodes.length - 1];
    const lastStep = stepById.get(lastNode.dataset.stepId);
    const lastStatus = statusById.get(lastStep?.id)?.status || "waiting";
    const lastOut = lastNode.querySelector('[data-port="out"]') || lastNode;
    const lastRect = lastOut.getBoundingClientRect();
    const outX = (lastRect.left + lastRect.width / 2 - stageRect.left) / zoom;
    const outY = (lastRect.top + lastRect.height / 2 - stageRect.top) / zoom;
    const exitEndX = vertical ? outX : outX + 44;
    const exitEndY = vertical ? outY + 34 : outY;
    const exitEdge = computeBezierEdge(outX, outY, exitEndX, exitEndY, vertical);
    desiredIds.add("__exit__");
    upsertEdgeGroup(svg, defs, {
      edgeId: "__exit__",
      isEntry: false,
      isExit: true,
      x1: outX,
      y1: outY,
      x2: exitEndX,
      y2: exitEndY,
      path: exitEdge.path,
      edgeState: lastStatus === "success" ? "success" : lastStatus === "failed" ? "failed" : "idle",
      edgeValid: true,
    });

    svg.querySelectorAll("[data-edge-id]").forEach((el) => {
      if (!desiredIds.has(el.dataset.edgeId)) el.remove();
    });

    if (host.pointerDragState?.moved) {
      inserts.classList.add("hidden");
      return;
    }
    inserts.classList.remove("hidden");
    inserts.innerHTML = "";
    insertButtons.forEach(({ index, mx, my }) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "wf-edge-insert-btn";
      btn.dataset.insertIndex = String(index);
      btn.setAttribute("aria-label", wfText('manualInsert', {a:index,b:index + 1}));
      btn.title = wfText('insert');
      btn.innerHTML = uiIconSvg("plus", "wf-edge-plus-icon");
      btn.style.left = `${mx.toFixed(1)}px`;
      btn.style.top = `${my.toFixed(1)}px`;
      btn.addEventListener("click", (event) => {
        event.stopPropagation();
        openNodePicker(index, btn);
      });
      inserts.append(btn);
    });
  }

  function scheduleEdgeSync(durationMs = 0) {
    const targetEnd = root.performance?.now ? root.performance.now() + durationMs : Date.now() + durationMs;
    edgeSyncUntil = Math.max(edgeSyncUntil, targetEnd);
    if (edgeSyncRaf || typeof root.requestAnimationFrame !== "function") {
      if (typeof root.requestAnimationFrame !== "function") syncCanvasEdges();
      return;
    }
    const tick = () => {
      edgeSyncRaf = 0;
      syncCanvasEdges();
      const now = root.performance?.now ? root.performance.now() : Date.now();
      if (now < edgeSyncUntil) {
        edgeSyncRaf = root.requestAnimationFrame(tick);
      }
    };
    edgeSyncRaf = root.requestAnimationFrame(tick);
  }

  function cancelEdgeSync() {
    if (edgeSyncRaf) root.cancelAnimationFrame?.(edgeSyncRaf);
    edgeSyncRaf = 0;
    edgeSyncUntil = 0;
  }

  return {
    syncCanvasEdges, scheduleEdgeSync, cancelEdgeSync,
  };
}
