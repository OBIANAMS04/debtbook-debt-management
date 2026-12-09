  var charts = {
    releases: function (h) { hbars(h, [{ label: 'STORY-000 Command Center', value: 1, total: 1 }, { label: 'STORY-900 Connected demo', value: 0, total: 1 }, { label: 'r0 Foundation', value: 0, total: 5 }, { label: 'r1 Proposal (none in plan)', value: 0, total: 0 }, { label: 'r2 Full build-out', value: 0, total: 14 }], 14, function (r) { return r.value + ' of ' + r.total; }); },
    load: function (h) { hbars(h, [{ label: 'Due 4 to 5 Dec (past)', value: 0, total: 5 }, { label: 'Due 7 to 9 Dec (to today)', value: 0, total: 6 }, { label: 'Due 10 to 12 Dec', value: 0, total: 4 }, { label: 'Due 13 to 15 Dec', value: 0, total: 4 }], 6, function (r) { return r.total + ' due'; }); },
    kinds: function (h) { hbars(h, [{ label: 'Functional', value: 13, total: 13 }, { label: 'Non-functional', value: 3, total: 3 }, { label: 'Safety (guardrails)', value: 2, total: 2 }, { label: 'Constraints', value: 2, total: 2 }], 13, function (r) { return String(r.total); }); }
  };
