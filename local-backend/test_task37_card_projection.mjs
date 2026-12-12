import assert from "node:assert/strict";
import test from "node:test";
import { projectDashboardCards, projectHomeWidgets } from "../js/core/home-widget-data.js";
import { formatFinanceMoney as money } from "../js/finance/format.js";

const row = { currency:"JPY", income_minor:123456, expense_minor:720, refund_minor:20, balance_minor:122756 };
const finance = { status:"ok", count:3, pending_count:null, review_count:0, by_currency:[row],
  recent:[{direction:"income", currency:"JPY", amount_minor:123456, occurred_at_ms:1}] };
const cards = (data, overrides) => projectDashboardCards({data, money, time:String, status:"unavailable", ...overrides});

test("cash values never reach masked copies, even if a previous response included totals", () => {
  const visible = cards({finance});
  assert.match(visible.finance.modes.balance.value, /JPY.*122,756/);
  assert.match(visible.finance.modes.balance.detail, /退款.*20/);
  assert.match(visible.finance.extra, /待核实数量未知/);
  const masked = cards({finance},{masked:true});
  assert.doesNotMatch(JSON.stringify(masked), /123,456|122,756|720|JPY/);
  assert.match(masked.finance.modes.balance.value,/已隐藏/);
  const malformed = cards({finance:{...finance,by_currency:[{...row,balance_minor:null}]}});
  assert.equal(malformed.finance.modes.balance.value,"数据不可用");
});

test("missing, offline, unauthorized and empty ledger results are distinct", () => {
  const value = (data,status) => cards(data,{status}).finance.modes.balance.value;
  assert.deepEqual([value(null,"loading"),value(null,"offline"),value({finance:{status:"restricted"}}),
    value(null,"unavailable"),value({finance:{status:"ok",count:0}})],
    ["正在加载","当前离线","无相应权限","数据不可用","本月暂无记录"]);
});

test("expired clipboard metadata and message contents are excluded from the projection", () => {
  const now = Date.now();
  const data = { clipboard:{status:"ok",recent:[{expires_at:new Date(now).toISOString(),source_platform:"android_app",item_type:"image"}]},
    messages:{status:"ok",unread_count:2,important_count:1,title:"private-message"} };
  const model = cards(data,{now});
  assert.equal(model.clipboard.state,"empty");
  assert.equal(model.messages.value,"2 条未读");
  assert.doesNotMatch(JSON.stringify(model), /private-message|Android|图片/);
});

test("mixed activity records are time ordered and can use existing module routes", () => {
  const {activity} = projectHomeWidgets({
    workflow:{recent:[{id:"a",name:"转换",updated_at:"2026-12-12T03:00Z"}]},
    tools:{recent:[{tool_id:"json-format",used_at:"2026-12-12T02:00Z"}]},
    records:[{id:"b",language:"japanese",total:3,finishedAt:"2026-12-12T02:30Z"}],
  });
  assert.deepEqual(activity.map(x=>x.path),["/tools/workflows","learning","/tools/json-format"]);
});
