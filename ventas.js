/* Ventas (facturación distribución, salón y consolidada) y Acuerdo Totals.
 * Código, estilos e informes copiados TAL CUAL del artefacto «UNITUR» (generado por tools/portar_ventas.py;
 * no editar a mano: cambiar el script y volver a generar). Corre dentro de un Shadow DOM para que los
 * estilos del artefacto no se mezclen con los de la app. */
(function () {
  'use strict';
  var CSS = "  :host{\n    --navy:#1F3A5F; --teal:#2E7D8C; --light:#F3F6FA; --line:#E6EBF1; --gray:#5B6B7F; --muted:#8A97A8;\n    --warn:#C2410C; --warnbg:#FDE8D7; --ink:#1E293B; --bg:#FAFBFD;\n  }\n  *{box-sizing:border-box}\n  :host{display:block;margin:0;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:var(--ink);background:var(--bg);font-size:14px}\n  header{background:var(--navy);color:#fff;border-bottom:4px solid var(--teal)}\n  .wrap{max-width:1180px;margin:0 auto;padding:0 24px}\n  .hrow{display:flex;justify-content:space-between;align-items:center;gap:16px;padding-top:18px;padding-bottom:18px;flex-wrap:wrap}\n  h1{margin:0;font-size:22px;font-weight:700;letter-spacing:-.01em}\n  .sub{opacity:.8;font-size:13px;margin-top:3px}\n  .hright{display:flex;align-items:center;gap:14px;flex-wrap:wrap;font-size:13px}\n  .status{opacity:.85}\n  .dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#7BD88F;margin-right:6px;vertical-align:middle}\n  .dot.off{background:#F5B971}\n  button{font:inherit;cursor:pointer;border-radius:8px;border:1px solid transparent}\n  .btn{background:#fff;color:var(--navy);padding:8px 14px;font-weight:600}\n  .btn:hover{background:#E9F1F8}\n  .btn:disabled{opacity:.6;cursor:default}\n  a.sheet{color:#fff;opacity:.85;text-decoration:underline;text-underline-offset:3px}\n  main.wrap{padding-top:22px;padding-bottom:60px}\n  .banner{border-radius:10px;padding:12px 16px;margin-bottom:18px;font-size:13px;line-height:1.5;background:#FFF7E6;border:1px solid #F5D9A8;color:#7A4B00}\n  .banner.err{background:#FDECEC;border-color:#F3B9B9;color:#8A1F1F}\n  .banner button{background:var(--navy);color:#fff;padding:6px 12px;margin-left:8px;font-weight:600}\n  .tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px}\n  .tab{background:#fff;border:1px solid var(--line);color:var(--gray);padding:8px 14px;font-weight:500}\n  .tab.on{background:var(--navy);border-color:var(--navy);color:#fff}\n  .tools{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:18px}\n  .search{flex:1;min-width:220px;max-width:360px;padding:9px 12px;border:1px solid var(--line);border-radius:8px;font:inherit;background:#fff}\n  .legend{font-size:12.5px;color:var(--gray);display:flex;align-items:center;gap:8px}\n  .sw{width:14px;height:14px;border-radius:3px;background:var(--warnbg);border-left:3px solid var(--warn)}\n  .kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:26px}\n  @media(min-width:1101px){#tkpis{grid-template-columns:repeat(5,1fr)}}\n  .kpi{background:#fff;border:1px solid var(--line);border-top:3px solid var(--teal);border-radius:10px;padding:14px 16px}\n  .kpi.w{border-top-color:var(--warn)}\n  .kl{font-size:12px;color:var(--gray)}\n  .kv{font-size:21px;font-weight:700;color:var(--navy);margin-top:4px;font-variant-numeric:tabular-nums}\n  .kpi.w .kv{color:var(--warn)}\n  h2{font-size:18px;color:var(--navy);margin:0 0 3px}\n  .h2sub{font-size:12.5px;color:var(--gray);margin-bottom:10px}\n  section{margin-bottom:34px}\n  .card{background:#fff;border:1px solid var(--line);border-radius:10px;overflow:hidden}\n  table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}\n  th{background:var(--navy);color:#fff;font-weight:600;font-size:12px;text-align:left;padding:11px 12px;white-space:nowrap}\n  td{padding:12px;border-bottom:1px solid var(--line);vertical-align:middle}\n  .r{text-align:right}.c{text-align:center}\n  tr.old td{background:var(--warnbg)}\n  tr.old td:first-child{box-shadow:inset 3px 0 0 var(--warn)}\n  .days{color:var(--muted)}\n  tr.old .days{color:var(--warn);font-weight:700}\n  .cli{font-weight:500}\n  .code{display:block;font-size:11px;color:var(--muted);margin-top:2px}\n  tr.sub td{background:var(--light);color:var(--navy);font-weight:600;font-size:13px;padding:9px 12px;border-bottom:8px solid #fff}\n  tr.tot td{background:var(--navy);color:#fff;font-weight:700;padding:13px 12px;border:0}\n  .sum td{padding:11px 12px}\n  .sum tbody tr:nth-child(even) td{background:#FAFBFD}\n  .sum .vn{font-weight:600;color:var(--navy)}\n  .sum .wv{color:var(--warn)}\n  .vlink{text-align:left;background:none;border:0;padding:0;color:var(--navy);font-weight:600;text-decoration:underline;text-decoration-color:#C8D3E0;text-underline-offset:3px}\n  .empty{padding:30px;text-align:center;color:var(--gray)}\n  footer{color:var(--muted);font-size:12px;margin-top:10px}\n  .pdfbtn{background:var(--navy);color:#fff;padding:9px 14px;font-weight:600;display:inline-flex;align-items:center;gap:7px;white-space:nowrap}\n  .pdfbtn:hover{background:#2A4B78}\n  .pdfbtn:disabled{opacity:.6;cursor:default}\n  .pdfbtn.sm{background:#fff;color:var(--navy);border:1px solid var(--line);padding:6px 11px;font-size:12.5px}\n  .pdfbtn.sm:hover{background:#EEF3F9}\n  .pdfbtn.xlsbtn{background:#1E7B45}\n  .pdfbtn.xlsbtn:hover{background:#17663A}\n  .pagehead .xlsbtn{align-self:center}\n  .ico{width:14px;height:14px;flex:0 0 auto}\n  .toolsr{display:flex;align-items:center;gap:16px;flex-wrap:wrap}\n  .sechead{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin-bottom:10px}\n  .sechead .h2sub{margin-bottom:0}\n  .meta{display:none}\n  .toast{position:fixed;left:50%;bottom:22px;transform:translate(-50%,20px);background:var(--navy);color:#fff;padding:10px 16px;border-radius:10px;font-size:13px;opacity:0;pointer-events:none;transition:.25s;box-shadow:0 6px 20px rgba(0,0,0,.15);max-width:90vw;text-align:center}\n  .toast.show{opacity:1;transform:translate(-50%,0)}\n  .toast.err{background:#8A1F1F}\n  @media (max-width:820px){\n    .kpis{grid-template-columns:repeat(2,1fr)}\n    .hide-sm{display:none}\n    td,th{padding:9px 8px}\n  }\n  /* ---------- Portal ---------- */\n  .brand{display:flex;align-items:center;gap:12px}\n  .logo{width:38px;height:38px;border-radius:10px;background:var(--teal);display:grid;place-items:center;font-weight:800;font-size:17px;color:#fff;letter-spacing:-.02em}\n  .bname{font-size:20px;font-weight:800;letter-spacing:.06em}\n  .nav{display:flex;gap:4px;background:rgba(255,255,255,.08);padding:4px;border-radius:10px}\n  .nav a{color:#fff;opacity:.78;text-decoration:none;padding:7px 14px;border-radius:7px;font-weight:600;font-size:13.5px;white-space:nowrap}\n  .nav a:hover{opacity:1;background:rgba(255,255,255,.08)}\n  .nav a.on{opacity:1;background:#fff;color:var(--navy)}\n  .pagehead{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;margin-bottom:16px}\n  .pagehead h1{color:var(--navy);font-size:24px}\n  .pagehead .sub{color:var(--gray);opacity:1}\n  .view{display:none}\n  .view.on{display:block}\n  .hero{background:linear-gradient(135deg,var(--navy),#2B5179);color:#fff;border-radius:14px;padding:30px 28px;margin-bottom:22px;position:relative;overflow:hidden}\n  .hero:after{content:\"\";position:absolute;right:-60px;top:-60px;width:240px;height:240px;border-radius:50%;background:rgba(46,125,140,.35)}\n  .hero h1{font-size:30px;letter-spacing:.04em;margin:0 0 6px;position:relative}\n  .hero p{margin:0;opacity:.85;position:relative}\n  .mods{display:grid;grid-template-columns:repeat(2,1fr);gap:16px}\n  .mod{background:#fff;border:1px solid var(--line);border-radius:14px;padding:22px;text-decoration:none;color:inherit;display:flex;flex-direction:column;gap:14px;transition:.15s;border-top:4px solid var(--teal)}\n  .mod:hover{box-shadow:0 8px 24px rgba(31,58,95,.10);transform:translateY(-2px)}\n  .mod h3{margin:0;color:var(--navy);font-size:18px}\n  .mod .desc{color:var(--gray);font-size:13px;margin-top:3px}\n  .mod .nums{display:grid;grid-template-columns:1fr 1fr;gap:12px}\n  .mod .nl{font-size:11.5px;color:var(--gray)}\n  .mod .nv{font-size:18px;font-weight:700;color:var(--navy);font-variant-numeric:tabular-nums}\n  .mod .nv.w{color:var(--warn)}\n  .mod .go{color:var(--teal);font-weight:600;font-size:13.5px;margin-top:auto}\n  .mod.soon{border-top-color:var(--line);opacity:.6;pointer-events:none}\n  .chips{display:flex;gap:6px;flex-wrap:wrap;align-items:center}\n  .chips .lbl{font-size:12.5px;color:var(--gray);margin-right:2px}\n  .chip{background:#fff;border:1px solid var(--line);color:var(--gray);padding:6px 11px;font-size:12.5px;font-weight:500;border-radius:999px}\n  .chip.on{background:var(--teal);border-color:var(--teal);color:#fff}\n  .kpi.g{border-top-color:#15803D}.kpi.g .kv{color:#15803D}\n  .kpi.rd{border-top-color:#B91C1C}.kpi.rd .kv{color:#B91C1C}\n  .in{color:#15803D}.out{color:#B91C1C}\n  .strong{font-weight:700;color:var(--navy)}\n  .muted{color:var(--muted)}\n  .badge{display:inline-block;padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:600}\n  .badge.in{background:#DCFCE7;color:#166534}.badge.out{background:#FEE2E2;color:#991B1B}\n  .cajatag{display:inline-block;background:var(--light);color:var(--navy);font-size:11px;font-weight:600;padding:2px 7px;border-radius:5px;margin-right:6px}\n  .mvt td{padding:11px 12px}\n  .mvt .tim{font-weight:700;white-space:nowrap}\n  .mvt .ley{font-weight:500}\n  .meta2{display:none}\n  .morewrap{text-align:center;margin-top:12px}\n  .linkbtn{background:none;border:0;color:var(--teal);font-weight:600;text-decoration:underline;padding:0}\n  .tabbadge{display:inline-block;background:#15803D;color:#fff;border-radius:999px;font-size:11px;font-weight:700;padding:1px 7px;margin-left:4px}\n  .kpi.chk{border-top-color:#15803D;background:#F0FDF4}.kpi.chk .kv{color:#15803D}\n  .kpi.chk.big{box-shadow:0 0 0 2px #15803D inset}\n  .mod .nv.g{color:#15803D}\n  .accgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin-bottom:8px}\n  .acccard{text-align:left;background:#fff;border:1px solid var(--line);border-left:5px solid var(--ac);border-radius:12px;padding:14px 16px;cursor:pointer;transition:.15s;font:inherit;color:inherit}\n  .acccard:hover{box-shadow:0 6px 18px rgba(31,58,95,.08)}\n  .acccard.on{box-shadow:0 0 0 2px var(--ac)}\n  .acccard.dim{opacity:.55}\n  .acc0{--ac:#2E7D8C}.acc1{--ac:#7C3AED}.acc2{--ac:#CA8A04}.acc3{--ac:#DB2777}\n  .accname{font-weight:700;color:var(--navy);font-size:15px;display:flex;align-items:center;gap:7px}\n  .accdot{width:9px;height:9px;border-radius:50%;background:var(--ac)}\n  .accdesc{font-size:11.5px;color:var(--muted);margin:2px 0 8px}\n  .accsaldo{font-size:21px;font-weight:700;color:var(--navy);font-variant-numeric:tabular-nums}\n  .accmeta{font-size:12px;margin-top:4px;font-variant-numeric:tabular-nums}\n  .acchint{font-size:12.5px;color:var(--gray);margin:2px 0 22px}\n  .acctag{display:inline-block;background:color-mix(in srgb,var(--ac) 14%,#fff);color:var(--ac);border:1px solid color-mix(in srgb,var(--ac) 35%,#fff);font-size:11px;font-weight:700;padding:1px 7px;border-radius:5px;margin-right:7px;white-space:nowrap}\n  tr.subacc td{background:#FAFBFD;font-size:13px}\n  tr.subacc .vlink{font-weight:500}\n  table.sum tr.tot.grand td{background:#2B2D42 !important;color:#fff !important;font-size:15px;white-space:nowrap}\n  .chkpill{display:inline-block;background:#DCFCE7;color:#166534;font-weight:600;font-size:12px;padding:3px 9px;border-radius:999px}\n  .badge.urg{background:#FDE8D7;color:#9A3412}.badge.dep{background:#DCFCE7;color:#166534}.badge.muted2{background:var(--light);color:var(--gray)}\n  .urgban{background:#FFF1E6;border-color:#F8C9A0;color:#7C2D12}\n  .depsec h2{color:#15803D;display:flex;align-items:center;gap:8px}\n  .depdot{width:10px;height:10px;border-radius:50%;background:#15803D;box-shadow:0 0 0 4px #DCFCE7}\n  .depsec .card{border:1px solid #BBE5C8;box-shadow:0 4px 16px rgba(21,128,61,.08)}\n  .depsec th{background:#15803D}\n  .depsec tr.tot td{background:#15803D}\n  .cht td{padding:12px}\n  .cht .cim{font-weight:700;white-space:nowrap}\n  .cht tr.ch.ok td{background:#F0FDF4}\n  .cht tr.ch.ok td:first-child{box-shadow:inset 4px 0 0 #15803D}\n  .cht tr.ch.urg td,.cht tr.ch.venc td{background:var(--warnbg)}\n  .cht tr.ch.urg td:first-child,.cht tr.ch.venc td:first-child{box-shadow:inset 4px 0 0 var(--warn)}\n  .cht tr.ch.dif td{color:var(--gray)}\n  .cht tr.ch.dif .cli{color:var(--ink)}\n  .dlgback{position:fixed;inset:0;background:rgba(15,23,42,.45);display:none;align-items:center;justify-content:center;z-index:50;padding:20px}\n  .dlgback.show{display:flex}\n  .dlg{background:#fff;border-radius:16px;padding:26px 24px 22px;max-width:380px;width:100%;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.25)}\n  .dlgicon{width:52px;height:52px;border-radius:12px;background:#FDECEC;color:#B91C1C;font-weight:800;font-size:14px;display:grid;place-items:center;margin:0 auto 12px}\n  .dlg h3{margin:0 0 4px;color:var(--navy);font-size:18px}\n  .dlgname{font-size:12.5px;color:var(--muted);margin-bottom:12px;word-break:break-word}\n  .dlg p{font-size:13.5px;color:var(--gray);line-height:1.5;margin:0 0 18px}\n  .dlgbtns{display:flex;gap:10px;justify-content:center}\n  .dlgbtns a.pdfbtn{text-decoration:none}\n  .chkpills{display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap}\n  .chkpill.dif{background:var(--light);color:var(--navy)}\n  .crange{display:inline-flex;gap:8px;align-items:center;margin-left:4px;flex-wrap:wrap}\n  .crange label{font-size:12.5px;color:var(--gray);display:inline-flex;align-items:center;gap:5px}\n  .crange input{font:inherit;font-size:12.5px;padding:5px 8px;border:1px solid var(--line);border-radius:8px;background:#fff;color:var(--ink)}\n  .subnav{display:flex;gap:4px;border-bottom:2px solid var(--line);margin:-4px 0 18px}\n  .subnav a{padding:10px 16px;text-decoration:none;color:var(--gray);font-weight:600;border-bottom:3px solid transparent;margin-bottom:-2px}\n  .subnav a.on{color:var(--navy);border-bottom-color:var(--teal)}\n  .kpis.k3{grid-template-columns:repeat(3,1fr)}\n  .ksub{font-size:11.5px;color:var(--muted);margin-top:3px}\n  .banner.pv{background:#EEF6F8;border-color:#BFDDE3;color:#1F4E57}\n  .tabbadge.warn{background:var(--warn)}\n  .mods{grid-template-columns:repeat(2,1fr)}\n  .mod.big{grid-column:1 / -1;border-top-color:var(--navy)}\n  .subs{display:grid;grid-template-columns:1fr 1fr;gap:12px}\n  .submod{background:var(--light);border-radius:12px;padding:16px;text-decoration:none;color:inherit;display:flex;flex-direction:column;gap:12px;border:1px solid transparent;transition:.15s}\n  .submod:hover{border-color:var(--teal);background:#fff}\n  .submod .sh{font-weight:700;color:var(--navy)}\n  .chartcard{padding:18px 16px 10px}\n  .bars{display:flex;gap:10px;align-items:flex-end;height:230px}\n  .bar{flex:1;display:flex;flex-direction:column;align-items:center;height:100%;min-width:0}\n  .bcol{flex:1;width:100%;max-width:64px;display:flex;align-items:flex-end}\n  .bfill{width:100%;background:#C9D6E5;border-radius:6px 6px 0 0}\n  .bar.sel .bfill{background:var(--teal)}\n  .bv{font-size:11px;color:var(--gray);margin-bottom:4px;white-space:nowrap}\n  .bar.sel .bv{color:var(--navy);font-weight:700}\n  .bl{font-size:12px;color:var(--gray);margin-top:6px}\n  .ranks{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px}\n  .rank{padding:4px 0}\n  .rankh{padding:12px 16px 4px}.rankh h3{margin:0;color:var(--navy);font-size:15px}\n  .rank td{padding:9px 14px;border-bottom:1px solid var(--line);vertical-align:middle}\n  .rank tr:last-child td{border-bottom:0}\n  .rn{width:22px;color:var(--muted);font-weight:700}\n  .rname{font-weight:600;font-size:13px}\n  .rbar{height:5px;background:var(--light);border-radius:3px;margin-top:6px}.rbar span{display:block;height:100%;background:var(--teal);border-radius:3px}\n  .rv{font-weight:700;white-space:nowrap;font-size:13px}\n  .steps3{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}\n  .step{background:#fff;border:1px solid var(--line);border-radius:12px;padding:14px 16px;display:flex;gap:12px}\n  .step p{margin:4px 0 0;font-size:13px;color:var(--gray);line-height:1.5}\n  .stn{flex:0 0 auto;width:26px;height:26px;border-radius:50%;background:var(--navy);color:#fff;display:inline-grid;place-items:center;font-weight:700;font-size:13px;margin-right:8px}\n  .totc tr.pendrow td{background:#FFF7ED}\n  .card:has(> table.totc){overflow-x:auto}\n  table.totc td,table.totc th{white-space:nowrap;padding-left:6px;padding-right:6px;font-size:12px}\n  table.totc .badge{font-size:11px;padding:3px 7px}\n  table.totc .code{white-space:normal}\n  table.totc td.imp{white-space:normal;width:140px;max-width:150px;vertical-align:top}\n  table.totc td.imp b{display:block;font-size:13px}\n  table.totc .impl{display:block;font-size:10.5px;color:var(--muted,#8a8f98);line-height:1.45;white-space:normal}\n  table.totc .impl .nw{white-space:nowrap}\n  table.totc th{white-space:normal}\n  table.totc td:first-child,table.totc td:nth-child(7){white-space:normal}\n  table.totc td:nth-child(7) .badge{display:inline-block;max-width:118px;line-height:1.3}\n  .mesgrid{display:grid;grid-template-columns:repeat(2,1fr);gap:14px}\n  .mesgrid{grid-auto-flow:dense}\n  .botcard{grid-column:1/-1}\n  .mesgrid .result{grid-column:1/-1}\n  .bot3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:6px 0 10px}\n  .b3{background:#fbf5ef;border-radius:12px;padding:12px 14px}\n  .b3l{font-size:12.5px;color:var(--muted,#6b6b7b);font-weight:600}\n  .b3v{font-size:20px;font-weight:800;margin-top:4px;font-variant-numeric:tabular-nums}\n  .b3u{font-size:13px;color:var(--muted,#6b6b7b);margin-top:2px}\n  .b3.rest .b3v{color:#2f7a55}.b3.neg .b3v{color:#b4463c}\n  @media (max-width:640px){.bot3{grid-template-columns:1fr}}\n  .wcard{padding:16px 18px}\n  .wtitle{font-weight:700;color:var(--navy);margin-bottom:10px;display:flex;align-items:center}\n  .wline{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-top:1px solid var(--line);align-items:flex-start}\n  .wl{font-size:13.5px}.wv{font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums}\n  .wline.neg .wv{color:#B91C1C}.wline.pos .wv{color:#15803D}.wline.muted .wv{color:var(--muted)}\n  .wline.sub{background:var(--light);margin:0 -18px;padding:10px 18px;border-top:0}\n  .wline.sub .wl{font-weight:600;color:var(--navy)}\n  .result{display:flex;flex-direction:column;justify-content:center;gap:6px}\n  .result.pend{border:2px solid var(--warn);background:#FFFBF7}.result.ok{border:2px solid #15803D;background:#F6FEF9}\n  .bigv{font-size:30px;font-weight:800;color:var(--navy);font-variant-numeric:tabular-nums}\n  .subnav{overflow-x:auto;scrollbar-width:none}.subnav a{white-space:nowrap}\n  .arttab td{padding:9px 12px}.arttab .rbar{max-width:420px}\n  .note{font-size:12px;color:var(--gray);margin-top:10px;line-height:1.6}\n  .bars.short{height:170px}\n  .artsec .tools{flex-wrap:wrap}\n  .sum tbody tr.tot td{background:var(--navy)!important;color:#fff}\n  .vista{display:flex;background:rgba(255,255,255,.08);border-radius:10px;padding:3px;gap:2px}\n  .vista button{background:none;border:0;color:#fff;opacity:.75;font-weight:600;font-size:12.5px;padding:6px 11px;border-radius:7px}\n  .vista button.on{background:var(--teal);opacity:1}\n  :host(.resumida) .det{display:none!important}\n  .segs{display:inline-flex;background:var(--light);border-radius:10px;padding:3px;gap:2px;margin-bottom:16px}\n  .seg{background:none;border:0;padding:7px 13px;border-radius:7px;font-weight:600;font-size:13px;color:var(--gray);text-decoration:none;cursor:pointer;font-family:inherit}\n  .seg.on{background:#fff;color:var(--navy);box-shadow:0 1px 3px rgba(0,0,0,.08)}\n  .splitmini{display:flex;gap:16px;font-size:12px;color:var(--gray);flex-wrap:wrap}.splitmini b{color:var(--navy)}\n  .splitcard{padding:18px}\n  .splitbar{display:flex;height:16px;border-radius:8px;overflow:hidden;background:var(--light)}\n  .se{background:#2E7D8C}.sm{background:#7FB8C4}.so{background:#C9D3DD}.cd{background:#1F3A5F}.cs{background:#2E7D8C}\n  .splitleg{display:flex;gap:22px;margin-top:10px;font-size:13px;flex-wrap:wrap}.splitleg.c{justify-content:center;font-size:12px;color:var(--gray)}\n  .dot{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:middle}\n  .bstack{width:100%;display:flex;flex-direction:column;border-radius:6px 6px 0 0;overflow:hidden}\n  .bstack span{display:block;min-height:0}\n  .kpi.big2{border-top-color:var(--navy)}\n  .tdsec .tools{justify-content:space-between}\n  .dcard{margin-top:12px;overflow:hidden}.dcard.excedente{border-color:#F8C9A0}\n  .dhead{display:flex;justify-content:space-between;align-items:center;padding:14px 16px;background:var(--light)}\n  .dcard.excedente .dhead{background:#FFF4EC}\n  details.soc{border-bottom:1px solid var(--line)}\n  details.soc summary{display:flex;justify-content:space-between;padding:12px 16px;cursor:pointer;list-style:none}\n  details.soc summary::-webkit-details-marker{display:none}\n  details.soc summary .sname:before{content:\"▸ \";color:var(--muted)}\n  details.soc[open] summary .sname:before{content:\"▾ \"}\n  details.soc[open] summary{background:var(--light)}\n  .sname{font-weight:600;color:var(--navy)}.sval{font-weight:700;font-variant-numeric:tabular-nums}\n  .socx{display:flex;justify-content:space-between;padding:12px 16px;border-bottom:1px solid var(--line)}\n  .socx.tot{background:var(--navy);color:#fff;border:0}.socx.tot .sname{color:#fff}\n  .note.pad{padding:10px 16px 14px}\n  .tmod{border-top-color:#B4530A}\n  .tmhead{display:flex;justify-content:space-between;gap:14px;align-items:flex-start;flex-wrap:wrap}\n  .tmpend{text-align:right}\n  @media(max-width:600px){.tmpend{text-align:left}}\n  .tbar{height:8px;background:#E3E9F0;border-radius:6px;overflow:hidden}\n  .tbar span{display:block;height:100%;background:var(--teal);border-radius:6px}\n  .tbar.over span{background:#B4530A}\n  .tccard{padding:16px 18px;margin-bottom:18px}\n  .tchead{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}\n  .tcl{font-size:12.5px;color:var(--gray);font-weight:600}\n  .tcv{font-size:28px;font-weight:800;color:var(--navy)}\n  .tcsrc{display:flex;gap:10px;flex-wrap:wrap}\n  .tcsrc>div{border:1px solid var(--line);border-radius:10px;padding:8px 12px;display:flex;flex-direction:column;min-width:150px}\n  .tcsrc>div.hi{border-color:var(--teal);background:#EAF4F6}\n  .tcsrc span{font-size:11.5px;color:var(--gray)} .tcsrc b{font-size:17px;color:var(--navy)} .tcsrc small{font-size:11px;color:var(--gray)}\n  .tcnote{font-size:12.5px;color:var(--gray);margin-top:10px}\n  .tchist{margin-top:8px;font-size:13px} .tchist summary{cursor:pointer;color:var(--teal);font-weight:600}\n  .res2{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:6px 0 10px}\n  .res2>div{background:#fff;border:1px solid var(--line);border-radius:10px;padding:10px 12px}\n  .res2 .rl{font-size:12px;color:var(--gray);font-weight:600}\n  .res2 .bigv{font-size:22px}\n  .restot{font-size:13.5px;margin:2px 0 10px;color:var(--navy)}\n  @media(max-width:600px){.res2{grid-template-columns:1fr}}\n  .selbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:4px 0 14px;font-size:13px}\n  .tag{display:inline-flex;align-items:center;gap:6px;background:var(--navy);color:#fff;border-radius:999px;padding:5px 6px 5px 12px;font-size:12.5px;font-weight:600}\n  .tag button{background:rgba(255,255,255,.2);border:0;color:#fff;border-radius:50%;width:20px;height:20px;cursor:pointer;line-height:1}\n  .linkbtn{background:none;border:0;color:var(--teal);font-weight:600;cursor:pointer;text-decoration:underline;font-family:inherit}\n  tr.selrow td{background:#EAF4F6!important}\n  input.psel{width:17px;height:17px;accent-color:#2E7D8C;cursor:pointer}\n  .grid2{display:grid;grid-template-columns:1fr 1fr;gap:16px}\n  @media(max-width:820px){.grid2{grid-template-columns:1fr}}\n  /* ---------- Celular ---------- */\n  @media (max-width:900px){\n    .nav{order:3;width:100%;justify-content:space-between}\n    .nav a{flex:1;text-align:center}\n  }\n  @media (max-width:640px){\n    :host{display:block;font-size:14px}\n    .mods{grid-template-columns:1fr}\n    .subs,.steps3,.mesgrid{grid-template-columns:1fr}\n    .kpis.k3{grid-template-columns:1fr 1fr}\n    .bars{gap:4px;height:190px}.bv{font-size:9px}\n    .subnav a{padding:9px 10px;font-size:13.5px}\n    .vista{order:2}\n    .segs{display:flex;overflow-x:auto}.seg{white-space:nowrap;font-size:12.5px;padding:7px 10px}\n    .tdsec .tools{flex-direction:column;align-items:stretch}\n    .artsec .chips{flex-wrap:wrap;overflow:visible}\n    .artsec .tools{flex-direction:column;align-items:stretch}\n    .mod .nv{font-size:15.5px;white-space:nowrap}\n    .mod .nums{gap:8px}\n    .hero{padding:22px 20px}.hero h1{font-size:24px}\n    .pagehead h1{font-size:20px}\n    .bname{font-size:17px}.logo{width:32px;height:32px;font-size:15px}\n    .nav a{padding:7px 6px;font-size:13px}\n    .mvt thead{display:none}\n    .mvt,.mvt tbody{display:block}\n    .mvt tr.mv{display:grid;grid-template-columns:1fr auto;gap:3px 12px;padding:12px 14px;border-bottom:1px solid var(--line)}\n    .mvt tr.mv td{display:none;padding:0;border:0}\n    .mvt tr.mv td.tle,.mvt tr.mv td.tim,.mvt tr.mv td.meta2{display:block}\n    .mvt td.tle{grid-column:1;grid-row:1}\n    .mvt td.tim{grid-column:2;grid-row:1;font-size:14.5px}\n    .mvt td.meta2{grid-column:1 / 3;grid-row:2;font-size:12px;color:var(--gray)}\n    .mvt .code{font-size:10.5px}\n    .chips{overflow-x:auto;flex-wrap:nowrap}\n    #cperiodwrap{flex-wrap:wrap;overflow:visible}\n    #cperiod{flex-wrap:wrap;overflow:visible}\n    .crange{margin:4px 0 0;width:100%}\n    .accgrid{grid-template-columns:1fr 1fr;gap:8px}\n    .acccard{padding:11px 12px}\n    .accsaldo{font-size:15px}\n    .accname{font-size:13.5px}\n    .accmeta{font-size:11px}\n    .cht thead{display:none}\n    .cht,.cht tbody{display:block}\n    .cht tr.ch{display:grid;grid-template-columns:1fr auto;gap:4px 12px;padding:12px 14px;border-bottom:1px solid var(--line)}\n    .cht tr.ch td{display:none;padding:0;border:0;background:none!important;box-shadow:none!important}\n    .cht tr.ch td.ccl,.cht tr.ch td.cim,.cht tr.ch td.meta2{display:block}\n    .cht td.ccl{grid-column:1;grid-row:1}.cht td.cim{grid-column:2;grid-row:1;font-size:15px}\n    .cht td.meta2{grid-column:1 / 3;grid-row:2;font-size:12px;color:var(--gray);line-height:1.8}\n    .cht tr.ch.ok{background:#F0FDF4;box-shadow:inset 4px 0 0 #15803D}\n    .cht tr.ch.urg,.cht tr.ch.venc{background:var(--warnbg);box-shadow:inset 4px 0 0 var(--warn)}\n    .cht tr.tot{display:flex;justify-content:space-between}\n    .cht tr.tot{background:var(--navy)}\n    .depsec .cht tr.tot{background:#15803D}\n    .cht tr.tot td{display:block;padding:11px 14px;background:transparent!important;font-size:13px}\n    .cht tr.tot td:last-child{white-space:nowrap}\n    .wrap{padding:0 14px}\n    .hrow{padding-top:14px;padding-bottom:12px;gap:10px}\n    h1{font-size:19px}\n    .hright{width:100%;justify-content:space-between;gap:10px}\n    .status{font-size:12px}\n    .btn{padding:7px 12px}\n    main.wrap{padding-top:14px;padding-bottom:50px}\n    .tabs{flex-wrap:nowrap;overflow-x:auto;margin:0 -14px 12px;padding:0 14px 4px;scrollbar-width:none}\n    .tabs::-webkit-scrollbar{display:none}\n    .tab{flex:0 0 auto;white-space:nowrap;padding:8px 13px}\n    .tools{flex-direction:column;align-items:stretch;gap:10px;margin-bottom:14px}\n    .search{max-width:none;min-width:0;width:100%;font-size:16px}\n    .toolsr{justify-content:space-between;gap:10px}\n    .toolsr .pdfbtn{padding:8px 12px;font-size:13px}\n    .kpis{gap:8px;margin-bottom:20px}\n    .kpi{padding:10px 12px}\n    .kl{font-size:11px}\n    .kv{font-size:16px}\n    h2{font-size:16px}\n    .sechead{align-items:center}\n    .sechead .h2sub{display:none}\n    .hide-xs{display:none}\n    /* facturas como tarjetas */\n    table.det thead{display:none}\n    table.det,table.det tbody{display:block}\n    table.det tr.inv{display:grid;grid-template-columns:1fr auto;gap:4px 12px;padding:12px 14px;border-bottom:1px solid var(--line)}\n    table.det tr.inv td{display:none;padding:0;border:0;background:none;box-shadow:none}\n    table.det tr.inv td.tcli,table.det tr.inv td.tsal,table.det tr.inv td.meta{display:block}\n    table.det tr.inv.old{background:var(--warnbg);box-shadow:inset 3px 0 0 var(--warn)}\n    td.tcli{grid-column:1;grid-row:1}\n    td.tsal{grid-column:2;grid-row:1;text-align:right;font-weight:700;color:var(--navy);font-size:15px}\n    td.meta{grid-column:1 / 3;grid-row:2;font-size:12px;color:var(--gray)}\n    .meta b{color:var(--warn)}\n    .meta .of{float:right;color:var(--muted)}\n    table.det tr.sub,table.det tr.tot{display:flex;justify-content:space-between;gap:0}\n    table.det tr.sub{background:var(--light);color:var(--navy);margin-bottom:6px}\n    table.det tr.tot{background:var(--navy)}\n    table.det tr.sub td,table.det tr.tot td{display:block;text-align:left;border:0;background:transparent;padding:10px 14px}\n    table.det tr.sub td.timp,table.det tr.tot td.timp{display:none}\n    table.det tr.sub td:first-child,table.det tr.tot td:first-child{flex:1;min-width:0}\n    table.det tr.sub td.tsal,table.det tr.tot td.tsal{text-align:right;white-space:nowrap;font-size:13px;color:inherit}\n    .sum td,.sum th{padding:10px 8px;font-size:12.5px}\n    footer{font-size:11px}\n  }\n  /* =================== REDISEÑO PASTEL =================== */\n  :host{ --navy:#2B2D42; --teal:#2F8A68; --light:#F6F3EE; --line:#ECE7DF; --gray:#6E6A7C; --muted:#A6A1B3; --ink:#2B2D42; --bg:#FBF8F4; --warn:#D2643A; --warnbg:#FFF0E6;\n    --acc:#6C63B5; --accbg:#EFECFB; --acc2:#C9C2F0; --shadow:0 1px 2px rgba(43,45,66,.04),0 8px 24px rgba(43,45,66,.06); }\n  :host([data-sec=fact]){--acc:#7464C0;--accbg:#EFEBFB;--acc2:#CDC4F3}\n  :host([data-sec=cob]){--acc:#3F78B5;--accbg:#E5F0FC;--acc2:#B9D5F3}\n  :host([data-sec=caj]){--acc:#2F8A68;--accbg:#E2F4EC;--acc2:#AEDEC8}\n  :host([data-sec=tot]){--acc:#C46A3A;--accbg:#FDEDE3;--acc2:#F5C9AC}\n  :host{display:block;background:var(--bg);font-family:\"Plus Jakarta Sans\",Inter,system-ui,sans-serif;font-size:14px}\n  header{background:rgba(255,255,255,.85);backdrop-filter:blur(10px);color:var(--ink);border-bottom:1px solid var(--line);position:sticky;top:0;z-index:20}\n  .hrow{padding-top:12px;padding-bottom:12px}\n  .brand{color:var(--ink)!important}\n  .logo{width:34px;height:34px;border-radius:11px;background:linear-gradient(135deg,#C9C2F0,#F5C9AC 60%,#AEDEC8);color:var(--ink);font-size:15px}\n  .bname{font-size:16px;letter-spacing:.12em;font-weight:800}\n  .brand .sub{color:var(--muted)}\n  .nav{background:none;padding:0;gap:4px}\n  .nav a{color:var(--gray);opacity:1;padding:8px 14px;border-radius:999px;font-weight:600}\n  .nav a:hover{background:var(--light)}\n  .nav a.on{background:var(--accbg);color:var(--acc)}\n  .hright{color:var(--gray)} .status{opacity:1}\n  .btn{background:#fff;color:var(--ink);border:1px solid var(--line);border-radius:999px;padding:6px 14px;font-weight:600}\n  .btn:hover{background:var(--light)}\n  a.sheet{color:var(--gray);opacity:1;text-decoration:none;border-bottom:1px dashed var(--muted)}\n  .vista{background:var(--light);border-radius:999px;padding:3px}\n  .vista button{color:var(--gray);opacity:1;font-weight:600;border-radius:999px}\n  .vista button.on{background:#fff;color:var(--acc);box-shadow:var(--shadow)}\n  .hend{display:flex;align-items:center;gap:12px;flex-wrap:wrap}\n  a.pcbtn{display:inline-flex;align-items:center;gap:6px;background:#6b1f2a;color:#fff;text-decoration:none;font-weight:600;font-size:13.5px;padding:9px 18px;border-radius:999px;box-shadow:0 2px 8px rgba(107,31,42,.22);white-space:nowrap;transition:background .15s}\n  a.pcbtn:hover{background:#8a2a38}\n  @media (max-width:640px){.hend{order:2}}\n  main.wrap{padding-top:30px} .wrap{max-width:1120px}\n  .banner,.banner.pv{background:var(--accbg);border:0;color:var(--ink);border-radius:16px}\n  /* portada */\n  .hero{background:none;color:var(--ink);padding:4px 0 22px;margin-bottom:4px}\n  .hero:after{display:none}\n  .hero h1{font-size:38px;font-weight:800;letter-spacing:-.02em}\n  .hero p{color:var(--gray);opacity:1;font-size:15px}\n  .hello{display:inline-block;background:#fff;box-shadow:var(--shadow);border-radius:999px;padding:6px 14px;font-weight:600;color:var(--acc);margin-bottom:12px;font-size:13px}\n  .mods{gap:16px}\n  .mods>.mod{grid-column:1 / -1}\n  .mod,.mod.big,.tmod{border:0;border-radius:22px;padding:24px;box-shadow:var(--shadow);background:#fff;position:relative;overflow:hidden}\n  .mod:hover{transform:translateY(-2px);box-shadow:0 2px 4px rgba(43,45,66,.05),0 14px 34px rgba(43,45,66,.10)}\n  .mod.big:not(.tmod){background:linear-gradient(135deg,#F3F0FD,#FFFFFF 55%)}\n  .mod[href=\"#cajas\"]{background:linear-gradient(135deg,#E6F6EE,#FFFFFF 55%)}\n  .tmod{background:linear-gradient(135deg,#FEF0E7,#FFFFFF 55%)}\n  .mod h3{font-size:18px;font-weight:800;display:flex;align-items:center;gap:10px}\n  .mod h3:before{content:\"\";width:12px;height:12px;border-radius:4px;background:#C9C2F0;flex:0 0 auto}\n  .mod[href=\"#cajas\"] h3:before{background:#9ED6BC}\n  .tmod h3:before{background:#F2B48F}\n  .mod .nv{font-size:21px;font-weight:700}\n  .mod .nv.g{color:#2F8A68}\n  .mod .go{color:var(--ink);font-weight:700}\n  .submod{background:rgba(255,255,255,.75);border:1px solid var(--line);border-radius:16px}\n  .submod:hover{background:#fff;border-color:#C9C2F0}\n  .tbar{background:#EEE9E2;height:10px}\n  .tbar span{background:linear-gradient(90deg,#F5C9AC,#C46A3A)}\n  .tbar.over span{background:var(--warn)}\n  .tabbadge{background:#2F8A68}\n  /* páginas */\n  .pagehead{margin-bottom:22px}\n  .pagehead h1{font-size:30px;font-weight:800;letter-spacing:-.02em;display:flex;align-items:center;gap:12px}\n  .pagehead h1:before{content:\"\";width:14px;height:14px;border-radius:5px;background:var(--acc2)}\n  .subnav{border-bottom:0;margin:0 0 12px;gap:6px;background:#fff;box-shadow:var(--shadow);border-radius:999px;padding:5px;display:inline-flex}\n  .subnav a{padding:8px 16px;border-radius:999px;border:0;margin:0;font-weight:600;color:var(--gray)}\n  .subnav a.on{background:var(--acc);color:#fff}\n  .subnav2{display:flex;gap:8px;margin:2px 0 22px}\n  .subnav2 a{padding:7px 15px;border-radius:999px;text-decoration:none;color:var(--gray);font-weight:600;font-size:13px;background:#fff;border:1px solid var(--line)}\n  .subnav2 a.on{background:var(--accbg);border-color:var(--acc2);color:var(--acc)}\n  .segs{background:#fff;box-shadow:var(--shadow);border-radius:999px}\n  .seg{border-radius:999px}\n  .seg.on{background:var(--accbg);color:var(--acc);box-shadow:none}\n  .kpis{gap:14px;margin-bottom:34px}\n  .kpi,.kpi.w,.kpi.g,.kpi.rd,.kpi.chk,.kpi.big2{background:#fff;border:0;border-radius:18px;padding:18px 20px;box-shadow:var(--shadow)}\n  .kpis .kpi:first-child{background:var(--accbg)}\n  .kpi.chk.big{box-shadow:var(--shadow);background:#E2F4EC}\n  .kl{color:var(--gray);font-size:12px;font-weight:600}\n  .kv{font-weight:800;font-size:22px;letter-spacing:-.01em}\n  .kpi.g .kv,.kpi.chk .kv{color:#2F8A68}\n  .kpi.w .kv{color:var(--warn)}\n  h2{font-size:18px;font-weight:800}\n  section{margin-bottom:40px}\n  .card{border:0;border-radius:18px;box-shadow:var(--shadow)}\n  th{background:var(--accbg);color:var(--acc);font-weight:700;font-size:11.5px;text-transform:uppercase;letter-spacing:.04em;border:0;padding:12px}\n  td{border-bottom:1px solid #F2EEE8}\n  .sum tbody tr:nth-child(even) td{background:transparent}\n  tr.sub td{background:#FBF9F6;color:var(--ink);border-bottom:1px solid var(--line)}\n  .sum tbody tr.tot td,tr.tot td,.depsec tr.tot td{background:var(--accbg)!important;color:var(--ink)!important;font-weight:800;border:0}\n  tr.old td{background:var(--warnbg)}\n  .depsec th{background:#E2F4EC;color:#2F8A68}\n  .depsec .card{border:0;box-shadow:var(--shadow)}\n  .depsec h2{color:#2F8A68}\n  .depdot{background:#2F8A68;box-shadow:0 0 0 5px #D6EFE3}\n  .tab{border-radius:999px;color:var(--gray);background:#fff;border:1px solid var(--line);font-weight:600}\n  .tab.on{background:var(--acc);border-color:var(--acc);color:#fff}\n  .chip{border-color:var(--line);font-weight:600}\n  .chip.on{background:var(--acc);border-color:var(--acc);color:#fff}\n  .pdfbtn{background:var(--acc);border-radius:999px;font-weight:700;padding:9px 18px}\n  .pdfbtn:hover{filter:brightness(.93);background:var(--acc)}\n  .pdfbtn.xlsbtn{background:#E2F4EC;color:#2F8A68;border:0}\n  .pdfbtn.xlsbtn:hover{background:#D3EEE1}\n  .pdfbtn.sm{background:#fff;color:var(--acc);border:1px solid var(--acc2)}\n  .vlink{color:var(--acc);text-decoration-color:var(--acc2)}\n  .linkbtn{color:var(--acc)}\n  .search{border-radius:999px;border-color:var(--line);padding:10px 16px;background:#fff}\n  .acccard{border:0;border-left:0;border-radius:18px;box-shadow:var(--shadow);background:linear-gradient(135deg,color-mix(in srgb,var(--ac) 10%,#fff),#fff 60%)}\n  .acc0{--ac:#3F9C8A}.acc1{--ac:#8E7CD6}.acc2{--ac:#D9A13B}.acc3{--ac:#D9739A}\n  .badge.muted2{background:var(--light)}\n  .toast{background:var(--ink);border-radius:999px}\n  .tccard{border:0;border-radius:18px;box-shadow:var(--shadow);background:linear-gradient(135deg,#FEF0E7,#fff 60%)}\n  .tcsrc>div{border:0;background:#fff;box-shadow:var(--shadow);border-radius:14px}\n  .tcsrc>div.hi{background:#FDEDE3;box-shadow:inset 0 0 0 2px #F5C9AC}\n  .res2>div{border:0;box-shadow:var(--shadow);border-radius:14px}\n  .wcard,.dcard,.splitcard,.chartcard{border:0}\n  .stn{background:var(--acc)!important}\n  .step{border:0!important;box-shadow:var(--shadow);border-radius:18px!important;background:#fff}\n  .cd{background:#9C8FE0}.cs{background:#F5B28C}\n  .se{background:#7CC9A6}.sm{background:#B3D9F2}.so{background:#E9E4F7}\n  .bstack{border-radius:10px 10px 0 0}\n  .rbar span{background:var(--acc2)!important;border-radius:6px}\n  details.soc[open] summary{background:var(--accbg)}\n  .socx.tot{background:var(--accbg);color:var(--ink)} .socx.tot .sname{color:var(--ink)}\n  footer{color:var(--muted)}\n  @media(min-width:1101px){#tkpis .kv{font-size:18px}}\n  @media (max-width:820px){ .hero h1{font-size:30px} .subnav{display:flex;overflow-x:auto} }\n  @media (max-width:600px){ .kpis,.kpis.k3{grid-template-columns:1fr} .kv{font-size:20px} .mod,.mod.big,.tmod{padding:18px} .mod .nums{grid-template-columns:1fr} .mod .nv{font-size:19px} .submod{padding:14px} .hero h1{font-size:30px} }\n  .bfill{background:var(--acc2)}\n  .bar.sel .bfill{background:var(--acc)}\n\n/* ---- BCRA libradores ---- */\n.bcra{display:inline-block;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;margin-left:6px;white-space:nowrap;vertical-align:middle}\n.bcra.ok{background:#E2F4EC;color:#2F8A68}.bcra.w{background:#FDF3D8;color:#9A6B00}.bcra.bad{background:#FDE4E4;color:#B3261E}.bcra.na{background:#EEF0F3;color:#667085}\n.bcrat td{vertical-align:top}.bcrat td.r b{white-space:nowrap}.bcrat .code{white-space:normal}.bcrat .ents{font-size:12px;color:var(--muted,#667085);line-height:1.5}\n.bcrat .ents b.s4,.bcrat .ents b.s5,.bcrat .ents b.s6{color:#B3261E}.bcrat .ents b.s2,.bcrat .ents b.s3{color:#9A6B00}\n.bcranote{font-size:12px;color:var(--muted,#667085);margin:8px 2px 0;line-height:1.5}\nbutton.bcra{border:0;cursor:pointer;font-family:inherit;line-height:1.5}button.bcra:hover{filter:brightness(.95);text-decoration:underline}\n.banner .blink,.blink{border:0!important;background:none!important;box-shadow:none!important;padding:0!important;border-radius:0!important;font:inherit;color:inherit!important;font-weight:700;text-decoration:underline;cursor:pointer;min-height:0!important}\n@keyframes bflash{0%,40%{background:#FFF1C2}100%{background:transparent}}.bcrat tr.flash td{animation:bflash 2.2s ease-out}\n.bcrat tr{scroll-margin-top:140px}\n.banner.bcraban{background:#FDE4E4;border-color:#F5B5B0;color:#7A1C16}\n.mvt tr.inirow td{background:var(--soft,#F6F4FA);border-top:2px solid var(--line,#E7E3EF)}\n  /* agregados para la app */\n  .vista{display:inline-flex;background:#fff;box-shadow:var(--shadow);border-radius:999px;padding:4px;gap:2px}\n  .vista button{border:0;background:none;color:var(--gray);font-weight:600;font-size:12.5px;padding:6px 12px;border-radius:999px}\n  .vista button.on{background:var(--accbg);color:var(--acc)}\n  .phacts{display:flex;gap:8px;align-items:center;flex-wrap:wrap}\n  .phacts a.pdfbtn{text-decoration:none}\n  .stamp{font-size:12px;color:var(--muted);margin-top:6px}\n  .view{display:block}\n  /* la app tiene menú lateral: el ancho útil es menor que la ventana, así que las tarjetas se acomodan al contenedor */\n  :host{container-type:inline-size}\n  .kv{white-space:nowrap}\n  @container (max-width:1000px){ .kpis,#tkpis{grid-template-columns:repeat(auto-fit,minmax(190px,1fr))} #tkpis .kv{font-size:19px} }\n  @container (max-width:560px){ .kpis,.kpis.k3,#tkpis{grid-template-columns:1fr} }\n  @media (max-width:600px){ .pagehead h1{font-size:24px} .subnav2{flex-wrap:wrap} }\n";
  var HTML = {
 "facturacion": "  <div class=\"view\" id=\"view-facturacion\">\n    <div class=\"pagehead\"><div><h1>Ventas</h1><div class=\"sub\">Facturación y cobranzas</div></div></div>\n    <div class=\"subnav\"><a href=\"#facturacion\" class=\"on\">Facturación distribución</a><a href=\"#salon\">Facturación salón</a><a href=\"#consolidado\">Facturación consolidada</a><a href=\"#cobranzas\">Cobranzas a realizar</a></div>\n    <div class=\"segs dist\"><a class=\"seg on\" href=\"#facturacion\">Ventas a clientes</a><a class=\"seg\" href=\"#internos\">Movimientos internos al salón</a></div>\n    <div class=\"tabs\" id=\"ftabs\"></div>\n    <div class=\"tools\"><div class=\"chips\"><span class=\"lbl\">Período:</span><span class=\"chips\" id=\"fper\"></span></div>\n      <div class=\"legend\">Sin SALON TURISMO (cliente interno)</div></div>\n    <div class=\"kpis\" id=\"fkpis\"></div>\n    <div id=\"fcontent\"></div>\n    <div id=\"fart\"></div>\n    <footer>Fuente: «detalle de facturación» y «resumen de cuentas» de Tango (vendedor de cada cliente). Montos = total de cada comprobante; las notas de crédito restan. Artículos: unidades (cajas × botellas por caja) e importe sin impuestos. Fanini y Macheroni se cuentan en Cuyo.</footer>\n  </div>",
 "internos": "  <div class=\"view\" id=\"view-internos\">\n    <div class=\"pagehead\"><div><h1>Ventas</h1><div class=\"sub\">Facturación y cobranzas</div></div></div>\n    <div class=\"subnav\"><a href=\"#facturacion\" class=\"on\">Facturación distribución</a><a href=\"#salon\">Facturación salón</a><a href=\"#consolidado\">Facturación consolidada</a><a href=\"#cobranzas\">Cobranzas a realizar</a></div>\n    <div class=\"segs dist\"><a class=\"seg\" href=\"#facturacion\">Ventas a clientes</a><a class=\"seg on\" href=\"#internos\">Movimientos internos al salón</a></div>\n    <div class=\"banner pv\"><b>SALON TURISMO es un cliente interno</b> (mercadería que pasa de la bodega al salón). No se cuenta en Facturación ni en Cobranzas. En Tango figura con $ 15.641.062 sin cobrar en 7 facturas, que no se van a cobrar.</div>\n    <div class=\"kpis\" id=\"ikpis\"></div>\n    <div id=\"icontent\"></div>\n    <div id=\"iart\"></div>\n    <footer>Fuente: «detalle de facturación» de Tango, cliente M00037 SALON TURISMO.</footer>\n  </div>",
 "salon": "  <div class=\"view\" id=\"view-salon\">\n    <div class=\"pagehead\"><div><h1>Ventas</h1><div class=\"sub\">Facturación y cobranzas</div></div></div>\n    <div class=\"subnav\"><a href=\"#facturacion\">Facturación distribución</a><a href=\"#salon\" class=\"on\">Facturación salón</a><a href=\"#consolidado\">Facturación consolidada</a><a href=\"#cobranzas\">Cobranzas a realizar</a></div>\n    <div class=\"tools\"><div class=\"chips\"><span class=\"lbl\">Período:</span><span class=\"chips\" id=\"sper\"></span></div></div>\n    <div class=\"kpis\" id=\"skpis\"></div>\n    <div id=\"scontent\"></div>\n    <div id=\"sart\"></div>\n    <footer>Fuente: «detalle de comprobantes» de Tango del cliente M00365 (facturas B del salón, con artículos) + facturas A tomadas de las cajas. Medio de cobro: cajas Efectivo Turismo (11102) y Mercado Pago Turismo (11107, desde abril, hasta el <span id=\"smphasta\"></span>).</footer>\n  </div>",
 "consolidado": "  <div class=\"view\" id=\"view-consolidado\">\n    <div class=\"pagehead\"><div><h1>Ventas</h1><div class=\"sub\">Facturación y cobranzas</div></div></div>\n    <div class=\"subnav\"><a href=\"#facturacion\">Facturación distribución</a><a href=\"#salon\">Facturación salón</a><a href=\"#consolidado\" class=\"on\">Facturación consolidada</a><a href=\"#cobranzas\">Cobranzas a realizar</a></div>\n    <div class=\"tools\"><div class=\"chips\"><span class=\"lbl\">Período:</span><span class=\"chips\" id=\"cper2\"></span></div></div>\n    <div class=\"kpis k3\" id=\"ckpis2\"></div>\n    <div id=\"ccontent2\"></div>\n    <div id=\"cprod\"></div>\n    <footer>Distribución sin los movimientos internos al salón (para no contarlos dos veces). Salón: efectivo + Mercado Pago.</footer>\n  </div>",
 "totals": "  <div class=\"view\" id=\"view-totals\">\n    <div class=\"pagehead\"><div><h1>Acuerdo Totals</h1><div class=\"sub\">Conciliación mensual del acuerdo entre Totals S.A. y UNITUR</div></div></div>\n    <div id=\"tcbar\"></div>\n    <div class=\"kpis\" id=\"tkpis\"></div>\n    <div class=\"tabs\" id=\"ttabs\"></div>\n    <div id=\"tcontent\"></div>\n    <div id=\"tdet\"></div>\n    <footer>Fuente: conciliaciones mensuales «RESUMEN UNITUR» (desde abril–mayo 2026; el mes en curso es parcial). Saldo del mes = dólares restantes − excedente de botellas + pagos de UNITUR.</footer>\n  </div>"
};
  function toast(msg, err) { App.toast(msg, err); }
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" }[c]));
const fmt = n => "$ " + n.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const today = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); })();
const DAY = 86400000;
const fdate = d => d.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" });
function parseDate(v) {
  if (v == null || v === "") return null;
  if (typeof v === "number" || /^\d{5}(\.\d+)?$/.test(String(v).trim())) {
    const t = new Date(Date.UTC(1899, 11, 30) + parseFloat(v) * DAY);
    return new Date(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate());
  }
  const m = String(v).trim().match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
  if (!m) return null;
  let y = +m[3]; if (y < 100) y += 2000;
  return new Date(y, +m[2] - 1, +m[1]);
}
function parseNum(v) {
  if (typeof v === "number") return v;
  let s = String(v ?? "").replace(/[^\d,.\-]/g, "");
  if (!s) return 0;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if ((s.match(/\./g) || []).length > 1) s = s.replace(/\./g, "");
  const n = parseFloat(s); return isNaN(n) ? 0 : n;
}
const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]/g, "");
const isoD = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fromIso = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ""); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const ddmm = d => d.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit" });
const sumBy = (xs, f) => xs.reduce((a, x) => a + f(x), 0);
const fileDate = () => { const d = today; return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`; };
const titleCase = s => s.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
const XLS_URL = "vendor/exceljs.min.js";
let xlsLoading = null;
function loadExcel() {
  if (window.ExcelJS) return Promise.resolve();
  if (!xlsLoading) xlsLoading = new Promise((ok, bad) => { const s = document.createElement("script"); s.src = XLS_URL; s.onload = () => ok(); s.onerror = () => { xlsLoading = null; bad(new Error("excel")); }; document.head.appendChild(s); });
  return xlsLoading;
}
const XF = { money: '"$" #,##0.00;[Red]-"$" #,##0.00', int: "#,##0", dec: "#,##0.00", pct: "0.0%", date: "dd/mm/yyyy" };
const XC = { navy: "FF1F3A5F", teal: "FF2E7D8C", light: "FFF3F6FA", zebra: "FFFAFBFD", sub: "FFE9EEF5", old: "FFFFF1E6", oldTx: "FFB4530A", green: "FF1E7B45", red: "FFB42318", note: "FFFFF8DC", noteCell: "FFFFFDF2", gray: "FF6B7A90", line: "FFD9E1EA", dep: "FFEAF6EE" };
function xSheet(wb, s) {
  const name = s.name.replace(/[\\\/\?\*\[\]:]/g, "-").slice(0, 31);
  const cols = s.notes === false ? s.columns : [...s.columns, { h: "Notas (manual)", w: 26, t: "text", note: true }];
  const n = cols.length;
  const ws = wb.addWorksheet(name, { pageSetup: { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 } },
    headerFooter: { oddFooter: "&LUNITUR - " + (s.title || "").replace(/&/g, "&&") + "&RPágina &P de &N" } });
  cols.forEach((c, i) => ws.getColumn(i + 1).width = c.w || 14);
  let r = 1;
  const line = (txt, font, h) => { ws.mergeCells(r, 1, r, n); const c = ws.getCell(r, 1); c.value = txt; c.font = font; c.alignment = { vertical: "middle" }; if (h) ws.getRow(r).height = h; r++; };
  line("UNITUR", { name: "Calibri", size: 18, bold: true, color: { argb: XC.navy } }, 26);
  line(s.title, { name: "Calibri", size: 13, bold: true, color: { argb: XC.teal } }, 20);
  line((s.sub ? s.sub + "   ·   " : "") + "Fecha de corte: " + fdate(today) + "   ·   Generado: " + new Date().toLocaleString("es-AR", { hour12: false, timeZone: "America/Argentina/Buenos_Aires" }), { name: "Calibri", size: 9.5, italic: true, color: { argb: XC.gray } });
  r++;
  if (s.kpis && s.kpis.length) {
    let span = 1, acc = cols[0].w || 14; while (acc < 34 && span < n - 2) { acc += cols[span].w || 14; span++; }
    const vEnd = Math.min(n, span + 2);
    for (const [lab, val, t] of s.kpis) {
      if (span > 1) ws.mergeCells(r, 1, r, span);
      ws.mergeCells(r, span + 1, r, vEnd);
      const a = ws.getCell(r, 1), b = ws.getCell(r, span + 1);
      a.value = lab; a.font = { size: 10, color: { argb: XC.gray } };
      b.value = val; b.numFmt = XF[t || "money"] || XF.money; b.font = { size: 12, bold: true, color: { argb: XC.navy } }; b.alignment = { horizontal: "left" };
      a.fill = b.fill = { type: "pattern", pattern: "solid", fgColor: { argb: XC.light } };
      r++;
    }
    r++;
  }
  const hr = r, head = ws.getRow(hr);
  cols.forEach((c, i) => { const cell = head.getCell(i + 1); cell.value = c.h;
    cell.font = { bold: true, color: { argb: c.note ? "FF5C4A00" : "FFFFFFFF" }, size: 10 };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: c.note ? XC.note : XC.navy } };
    cell.alignment = { vertical: "middle", horizontal: ["money", "int", "dec", "pct"].includes(c.t) ? "right" : c.t === "date" ? "center" : "left", wrapText: true };
    cell.border = { bottom: { style: "thin", color: { argb: XC.line } } }; });
  head.height = 30; r++;
  const first = r; let grpStart = r, zebra = false;
  const accTot = cols.map(() => 0), accSub = cols.map(() => 0);
  for (const row of s.rows) {
    const k = row.k || "";
    if (k === "group") {
      ws.mergeCells(r, 1, r, n); const c = ws.getCell(r, 1); c.value = row.c[0];
      c.font = { bold: true, color: { argb: XC.navy }, size: 10.5 }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: XC.light } };
      ws.getRow(r).height = 20; r++; grpStart = r; zebra = false; accSub.fill(0); continue;
    }
    const x = ws.getRow(r);
    cols.forEach((c, i) => {
      const cell = x.getCell(i + 1); let v = row.c[i];
      const isNum = ["money", "int", "dec", "pct"].includes(c.t);
      if ((k === "sub" || k === "tot") && isNum && c.sum !== false && (v === undefined || typeof v === "number")) {
        const L = ws.getColumn(i + 1).letter, from = k === "sub" ? grpStart : first;
        const res = k === "sub" ? accSub[i] : accTot[i];
        if (r > from) { cell.value = { formula: `SUBTOTAL(9,${L}${from}:${L}${r - 1})`, result: Math.round(res * 100) / 100 }; }
        else cell.value = typeof v === "number" ? v : null;
      } else cell.value = v === undefined || v === "" ? null : v;
      if (isNum) cell.numFmt = XF[c.t]; else if (c.t === "date") { cell.numFmt = XF.date; cell.alignment = { horizontal: "center" }; }
      if (c.wrap) cell.alignment = { wrapText: true, vertical: "top" };
      cell.border = { bottom: { style: "hair", color: { argb: XC.line } } };
      if (c.note && !k) cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: XC.noteCell } };
    });
    if (k === "tot" || k === "sub") x.eachCell({ includeEmpty: true }, c => { if (c.numFmt === XF.money) c.numFmt = '"$" #,##0.00;-"$" #,##0.00'; });
    if (k === "tot") { x.eachCell({ includeEmpty: true }, c => { c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: XC.navy } }; c.font = { bold: true, color: { argb: "FFFFFFFF" } }; }); x.height = 20; }
    else if (k === "sub") { x.eachCell({ includeEmpty: true }, c => { c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: XC.sub } }; c.font = { bold: true, color: { argb: XC.navy } }; }); }
    else {
      if (k === "old") x.eachCell({ includeEmpty: true }, (c, ci) => { if (!cols[ci - 1].note) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: XC.old } }; });
      else if (k === "dep") x.eachCell({ includeEmpty: true }, (c, ci) => { if (!cols[ci - 1].note) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: XC.dep } }; });
      else if (zebra) x.eachCell({ includeEmpty: true }, (c, ci) => { if (!cols[ci - 1].note) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: XC.zebra } }; });
      cols.forEach((c, i) => { if (c.color) { const v = row.c[i]; if (typeof v === "number") x.getCell(i + 1).font = { bold: true, color: { argb: v >= 0 ? XC.green : XC.red } }; } });
      if (row.bold) x.getCell(row.bold).font = { bold: true, color: { argb: k === "old" ? XC.oldTx : XC.navy } };
      zebra = !zebra;
    }
    if (k !== "sub" && k !== "tot") row.c.forEach((v, i) => { if (typeof v === "number") { accTot[i] += v; accSub[i] += v; } });
    if (k === "sub") { grpStart = r + 1; zebra = false; accSub.fill(0); }
    r++;
  }
  if (s.filter !== false && r > first) ws.autoFilter = { from: { row: hr, column: 1 }, to: { row: r - 1, column: n } };
  ws.views = [{ state: "frozen", ySplit: hr, showGridLines: false }];
  ws.pageSetup.printTitlesRow = `${hr}:${hr}`;
  if (s.note) { r++; ws.mergeCells(r, 1, r, n); const c = ws.getCell(r, 1); c.value = s.note; c.font = { italic: true, size: 9, color: { argb: XC.gray } }; c.alignment = { wrapText: true }; ws.getRow(r).height = 30; }
  return ws;
}
function xWorkbook(sheets) {
  const wb = new ExcelJS.Workbook(); wb.creator = "UNITUR"; wb.created = new Date(); wb.calcProperties.fullCalcOnLoad = true;
  sheets.forEach(s => xSheet(wb, s));
  return wb;
}
const dOnly = d => d ? new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) : null;
const NOTE_MANUAL = "La columna «Notas (manual)» queda libre para agregar datos a mano. Si insertás filas dentro de una tabla, los subtotales y totales se recalculan solos.";

  const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  const pct = (a, b) => (b ? Math.round((a - b) / Math.abs(b) * 100) : null);
  const sfmt = n => (n < 0 ? "− " : "") + fmt(Math.abs(n));

  /* ---------- Ventas: facturación distribución, internos, salón, consolidado ---------- */
  function motorVentas(FACT, SAL) {
    let ROOT = null;
    const $ = id => ROOT.getElementById(id);
const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const MESES_L = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const fst = { vend: "__ALL__", per: "mes", q: "" };
const FHASTA = parseDate(FACT.hasta);
const CUR_K = FHASTA.getFullYear() * 12 + FHASTA.getMonth(), CUR_M = "m:" + CUR_K; // mes en curso: así abren los filtros de Ventas
const fComps = FACT.comps.map(c => ({ fecha: parseDate(c[0]), cod: c[1], cli: c[2], vend: c[3] || "Sin vendedor", t: c[4], n: c[5], tot: c[6] }))
  .filter(c => !FACT.internos.includes(c.cod));
const allLines = FACT.lines.map(l => ({ fecha: parseDate(l[0]), cod: l[1], art: l[2], uni: l[3], imp: l[4], n: l[5] }));
const fLines = allLines.filter(l => !FACT.internos.includes(l.cod));
const iLines = allLines.filter(l => FACT.internos.includes(l.cod));
const iComps = FACT.comps.map(c => ({ fecha: parseDate(c[0]), cod: c[1], cli: c[2], t: c[4], n: c[5], tot: c[6] })).filter(c => FACT.internos.includes(c.cod));
const vendOf = {}; fComps.forEach(c => vendOf[c.cod] = c.vend);
const ym = d => d.getFullYear() * 12 + d.getMonth();
const FPER = [["mes", "Este mes"], ["anterior", "Mes anterior"], ["3m", "Últimos 3 meses"], ["anio", "Todo el año"]];
function fRange() {
  const ref = FHASTA, y = ref.getFullYear(), m = ref.getMonth();
  if (fst.per === "mes") return { from: new Date(y, m, 1), to: ref, label: `${MESES_L[m]} al ${ddmm(ref)}`, prev: { from: new Date(y, m - 1, 1), to: new Date(y, m - 1, ref.getDate()) }, prevLabel: `${MESES_L[(m + 11) % 12]} al mismo día` };
  if (fst.per === "anterior") return { from: new Date(y, m - 1, 1), to: new Date(y, m, 0), label: MESES_L[(m + 11) % 12], prev: { from: new Date(y, m - 2, 1), to: new Date(y, m - 1, 0) }, prevLabel: MESES_L[(m + 10) % 12] };
  if (fst.per === "3m") return { from: new Date(y, m - 2, 1), to: ref, label: "últimos 3 meses", prev: { from: new Date(y, m - 5, 1), to: new Date(y, m - 2, 0) }, prevLabel: "los 3 meses anteriores" };
  return { from: new Date(y, 0, 1), to: ref, label: `todo ${y}`, prev: null };
}
const inR = (d, r) => d >= r.from && d <= r.to;
function fFiltered(r) {
  let cs = fComps.filter(c => inR(c.fecha, r));
  if (fst.vend !== "__ALL__") cs = cs.filter(c => c.vend === fst.vend);
  return cs;
}
const pct = (a, b) => (b ? Math.round((a - b) / Math.abs(b) * 100) : null);
function fmtM(n) { return Math.abs(n) >= 1e5 ? "$ " + (n / 1e6).toLocaleString("es-AR", { maximumFractionDigits: 1 }) + " M" : fmt(n); }
const sfmt = n => (n < 0 ? "− " : "") + fmt(Math.abs(n));

function renderFact() {
  const vs = [...new Set(fComps.map(c => c.vend))].sort((a, b) => a.localeCompare(b, "es"));
  $("ftabs").innerHTML = [["__ALL__", "Todos los vendedores"], ...vs.map(v => [v, v])].map(([k, l]) => `<button class="tab ${fst.vend === k ? "on" : ""}" data-v="${esc(k)}">${esc(l)}</button>`).join("");
  $("ftabs").querySelectorAll(".tab").forEach(b => b.onclick = () => { fst.vend = b.dataset.v; renderFact(); });
  $("fper").innerHTML = FPER.map(([k, l]) => `<button class="chip ${fst.per === k ? "on" : ""}" data-p="${k}">${l}</button>`).join("");
  $("fper").querySelectorAll(".chip").forEach(b => b.onclick = () => { fst.per = b.dataset.p; renderFact(); });
  const r = fRange(), cs = fFiltered(r);
  const tot = sumBy(cs, c => c.tot), nf = cs.filter(c => c.t === "FAC").length;
  let prevTot = null, delta = null;
  if (r.prev) { prevTot = sumBy(fComps.filter(c => inR(c.fecha, r.prev) && (fst.vend === "__ALL__" || c.vend === fst.vend)), c => c.tot); delta = pct(tot, prevTot); }
  const dias = new Set(cs.map(c => c.fecha.getTime())).size;
  const ls = fLines.filter(l => inR(l.fecha, r) && (fst.vend === "__ALL__" || vendOf[l.cod] === fst.vend));
  const unis = sumBy(ls, l => l.uni);
  $("fkpis").innerHTML = `
    <div class="kpi"><div class="kl">Facturado en ${esc(r.label)}</div><div class="kv">${fmt(tot)}</div></div>
    <div class="kpi ${delta == null ? "" : delta >= 0 ? "g" : "rd"}"><div class="kl">${r.prev ? `Contra ${esc(r.prevLabel)}` : "Comparación"}</div><div class="kv">${delta == null ? "–" : (delta >= 0 ? "▲ " : "▼ ") + Math.abs(delta) + " %"}</div><div class="ksub">${prevTot != null ? fmt(prevTot) : "Sin período anterior"}</div></div>
    <div class="kpi"><div class="kl">Promedio por día facturado (${dias} días)</div><div class="kv">${fmt(dias ? tot / dias : 0)}</div></div>
    <div class="kpi"><div class="kl">Facturas · unidades vendidas</div><div class="kv">${nf} · ${unis.toLocaleString("es-AR")}</div></div>`;
  $("fcontent").innerHTML = fChart() + fRankings(cs, ls, r);
}
function fChart() {
  const y = FHASTA.getFullYear(), months = [];
  const first = Math.min(...fComps.map(c => ym(c.fecha)));
  for (let k = first; k <= ym(FHASTA); k++) months.push(k);
  const r = fRange(), vals = months.map(k => sumBy(fComps.filter(c => ym(c.fecha) === k && (fst.vend === "__ALL__" || c.vend === fst.vend)), c => c.tot));
  const max = Math.max(...vals, 1);
  const bars = months.map((k, i) => {
    const m = k % 12, yy = Math.floor(k / 12), d1 = new Date(yy, m, 1), sel = d1 <= r.to && new Date(yy, m + 1, 0) >= r.from;
    const partial = k === ym(FHASTA);
    return `<div class="bar ${sel ? "sel" : ""}" title="${MESES_L[m]}: ${fmt(vals[i])}"><div class="bv">${fmtM(vals[i])}</div><div class="bcol"><div class="bfill" style="height:${Math.max(2, vals[i] / max * 100)}%"></div></div><div class="bl">${MESES[m]}${partial ? "*" : ""}</div></div>`;
  }).join("");
  return `<section><h2>Facturación por mes</h2><div class="h2sub">${fst.vend === "__ALL__" ? "Todos los vendedores" : esc(fst.vend)} — resaltado el período elegido. * mes en curso, hasta el ${ddmm(FHASTA)}.</div>
    <div class="card chartcard"><div class="bars">${bars}</div></div></section>`;
}
function rankTable(title, sub, rows, cols, total) {
  const max = Math.max(...rows.map(r => r.v), 1);
  return `<div class="card rank"><div class="rankh"><h3>${title}</h3><div class="h2sub">${sub}</div></div>
    <table><tbody>${rows.map((r, i) => `<tr><td class="rn">${i + 1}</td><td><div class="rname">${esc(r.name)}</div>${r.sub ? `<div class="code">${esc(r.sub)}</div>` : ""}<div class="rbar"><span style="width:${r.v / max * 100}%"></span></div></td>
      <td class="r rv">${cols(r)}</td></tr>`).join("") || `<tr><td class="empty">Sin datos en el período.</td></tr>`}</tbody></table></div>`;
}
function fRankings(cs, ls, r) {
  const tot = sumBy(cs, c => c.tot) || 1;
  const agg = (xs, key, val) => { const m = new Map(); xs.forEach(x => m.set(key(x), (m.get(key(x)) || 0) + val(x))); return [...m.entries()].map(([name, v]) => ({ name, v })).sort((a, b) => b.v - a.v); };
  const byV = agg(cs, c => c.vend, c => c.tot).map(x => ({ ...x, sub: Math.round(x.v / tot * 100) + " % del total" }));
  const byC = agg(cs, c => c.cli, c => c.tot).slice(0, 10).map(x => ({ ...x, sub: vendOf[(cs.find(c => c.cli === x.name) || {}).cod] || "" }));
  const prodM = new Map(); ls.forEach(l => { const p = prodM.get(l.art) || { name: l.art, v: 0, uni: 0 }; p.v += l.imp; p.uni += l.uni; prodM.set(l.art, p); });
  const byP = [...prodM.values()].sort((a, b) => b.uni - a.uni).slice(0, 10).map(p => ({ ...p, v: p.uni, sub: fmt(p.v) + " sin impuestos" }));
  return `<section class="det"><h2>Rankings</h2><div class="h2sub">${esc(r.label)}</div><div class="ranks">
    ${fst.vend === "__ALL__" ? rankTable("Por vendedor", "Facturado", byV, x => fmt(x.v)) : ""}
    ${rankTable("Top 10 clientes", "Facturado", byC, x => fmt(x.v))}
    ${rankTable("Top 10 artículos", "Unidades vendidas", byP, x => x.v.toLocaleString("es-AR") + " u.")}
  </div></section>`;
}

// =================== RANKING POR ARTÍCULO (componente) ===================
const AST = {
  ventas: { el: "fart", lines: () => fLines, per: CUR_M, cfrom: "", cto: "", q: "", title: "Ventas por artículo", sub: "Unidades vendidas de cada producto, todos los clientes y vendedores" },
  internos: { el: "iart", lines: () => iLines, per: CUR_M, cfrom: "", cto: "", q: "", title: "Unidades pasadas al salón por artículo", sub: "Movimientos internos a SALON TURISMO" },
};
function artRange(st) {
  if (st.per === "todo") return { from: null, to: null, label: "todo el período" };
  if (st.per.startsWith("m:")) { const k = +st.per.slice(2), y = Math.floor(k / 12), m = k % 12; return { from: new Date(y, m, 1), to: new Date(y, m + 1, 0), label: `${MESES_L[m]} ${y}` }; }
  let f = fromIso(st.cfrom), t = fromIso(st.cto); if (f && t && f > t) [f, t] = [t, f];
  return { from: f, to: t, label: f && t ? `del ${fdate(f)} al ${fdate(t)}` : f ? `desde el ${fdate(f)}` : t ? `hasta el ${fdate(t)}` : "todo el período" };
}
function renderArt(key) {
  const st = AST[key], all = st.lines(), cont = $(st.el); if (!cont) return;
  const months = [...new Set(all.map(l => ym(l.fecha)).concat(CUR_K))].sort((a, b) => a - b);
  const r = artRange(st);
  let ls = all.filter(l => (!r.from || l.fecha >= r.from) && (!r.to || l.fecha <= r.to));
  const agg = new Map(); ls.forEach(l => { const p = agg.get(l.art) || { art: l.art, uni: 0, imp: 0 }; p.uni += l.uni; p.imp += l.imp; agg.set(l.art, p); });
  let rows = [...agg.values()].sort((a, b) => b.uni - a.uni);
  const totU = sumBy(rows, p => p.uni) || 1, totI = sumBy(rows, p => p.imp), max = Math.max(...rows.map(p => p.uni), 1);
  const q = norm(st.q); const shown = q ? rows.filter(p => norm(p.art).includes(q)) : rows;
  const chips = [["todo", "Todo"], ...months.map(k => ["m:" + k, MESES[k % 12] + (Math.floor(k / 12) !== FHASTA.getFullYear() ? " " + Math.floor(k / 12) : "")]), ["custom", "Personalizado"]];
  cont.innerHTML = `<section class="artsec det"><div class="sechead"><div><h2>${st.title}</h2><div class="h2sub">${st.sub} — ${esc(r.label)}</div></div></div>
    <div class="tools"><input class="search" data-k="${key}" type="search" placeholder="Buscar artículo" value="${esc(st.q)}">
      <div class="chips"><span class="lbl">Mes:</span><span class="chips">${chips.map(([k, l]) => `<button class="chip ${st.per === k ? "on" : ""}" data-k="${key}" data-p="${k}">${l}</button>`).join("")}
      ${st.per === "custom" ? `<span class="crange"><label>Desde <input type="date" data-k="${key}" data-f="cfrom" value="${esc(st.cfrom)}"></label><label>Hasta <input type="date" data-k="${key}" data-f="cto" value="${esc(st.cto)}"></label></span>` : ""}</span></div></div>
    <div class="card"><table class="arttab"><thead><tr><th class="c">#</th><th>Artículo</th><th class="r">Unidades</th><th class="r hide-xs">% del total</th><th class="r hide-sm">Importe sin impuestos</th></tr></thead><tbody>
    ${shown.map(p => `<tr><td class="c rn">${rows.indexOf(p) + 1}</td><td><div class="rname">${esc(p.art)}</div><div class="rbar"><span style="width:${p.uni / max * 100}%"></span></div></td>
      <td class="r strong">${p.uni.toLocaleString("es-AR")}</td><td class="r hide-xs muted">${(p.uni / totU * 100).toLocaleString("es-AR", { maximumFractionDigits: 1 })} %</td><td class="r hide-sm">${fmt(p.imp)}</td></tr>`).join("") || `<tr><td colspan="5" class="empty">Sin ventas en el período.</td></tr>`}
    <tr class="tot"><td></td><td>TOTAL (${rows.length} artículos)</td><td class="r">${sumBy(rows, p => p.uni).toLocaleString("es-AR")}</td><td class="r hide-xs">100 %</td><td class="r hide-sm">${fmt(totI)}</td></tr></tbody></table></div>
    ${key === "salon" ? `<div class="note">Artículos unificados (el ticket del salón y la factura los cargan con códigos distintos): ${Object.entries(SAL.unidos).map(([c, v]) => `<b>${esc(c)}</b> ← ${v.map(esc).join(" / ")}`).join(" · ")}. Fletes no se cuentan como artículo. ${SAL.sinDet.n} facturas A (${fmt(SAL.sinDet.imp)}) suman en el total pero no tienen detalle de artículos.</div>` : ""}
    ${key === "ventas" && Object.keys(FACT.unidos).length ? `<div class="note">Artículos unificados (estaban cargados con dos nombres): ${Object.entries(FACT.unidos).map(([c, v]) => `<b>${esc(c)}</b> ← ${v.map(esc).join(" / ")}`).join(" · ")}. Las unidades salen de multiplicar las cajas por las botellas de cada caja (6x750, 6x1125…).</div>` : ""}
  </section>`;
  cont.querySelectorAll(".chip").forEach(b => b.onclick = () => {
    const s2 = AST[b.dataset.k]; s2.per = b.dataset.p;
    if (s2.per === "custom" && !s2.cfrom && !s2.cto) { s2.cfrom = isoD(new Date(FHASTA.getFullYear(), FHASTA.getMonth(), 1)); s2.cto = isoD(FHASTA); }
    renderArt(b.dataset.k);
  });
  cont.querySelectorAll("input[type=date]").forEach(i => i.onchange = () => { AST[i.dataset.k][i.dataset.f] = i.value; renderArt(i.dataset.k); });
  const sb = cont.querySelector("input.search");
  sb.oninput = () => { AST[key].q = sb.value; const pos = sb.selectionStart; renderArt(key); const n = $(st.el).querySelector("input.search"); n.focus(); n.setSelectionRange(pos, pos); };
}

// =================== MOVIMIENTOS INTERNOS (SALON TURISMO) ===================
function renderInternos() {
  const tot = sumBy(iComps, c => c.tot), uni = sumBy(iLines, l => l.uni);
  const last = iComps.map(c => c.fecha).sort((a, b) => b - a)[0];
  $("ikpis").innerHTML = `
    <div class="kpi"><div class="kl">Total pasado al salón</div><div class="kv">${fmt(tot)}</div><div class="ksub">Facturado en Tango, no se cobra</div></div>
    <div class="kpi"><div class="kl">Unidades pasadas</div><div class="kv">${uni.toLocaleString("es-AR")}</div></div>
    <div class="kpi"><div class="kl">Comprobantes</div><div class="kv">${iComps.length}</div></div>
    <div class="kpi"><div class="kl">Último movimiento</div><div class="kv">${last ? fdate(last) : "–"}</div></div>`;
  const months = [...new Set(iComps.map(c => ym(c.fecha)))].sort((a, b) => a - b);
  const vals = months.map(k => sumBy(iComps.filter(c => ym(c.fecha) === k), c => c.tot)), max = Math.max(...vals, 1);
  const bars = months.map((k, i) => `<div class="bar sel"><div class="bv">${fmtM(vals[i])}</div><div class="bcol"><div class="bfill" style="height:${Math.max(2, vals[i] / max * 100)}%"></div></div><div class="bl">${MESES[k % 12]}</div></div>`).join("");
  const comps = iComps.slice().sort((a, b) => b.fecha - a.fecha).map(c => {
    const u = sumBy(iLines.filter(l => l.n === c.n), l => l.uni);
    return `<tr><td>${fdate(c.fecha)}</td><td>${esc(c.t)} ${esc(c.n)}</td><td class="r">${u.toLocaleString("es-AR")} u.</td><td class="r strong">${fmt(c.tot)}</td></tr>`;
  }).join("");
  $("icontent").innerHTML = `<section><h2>Por mes</h2><div class="h2sub">Lo que se pasó de la bodega al salón cada mes, en pesos</div>
    <div class="card chartcard"><div class="bars short">${bars}</div></div></section>
    <section><h2>Comprobantes</h2><div class="h2sub">Del más reciente al más antiguo</div>
    <div class="card"><table class="sum"><thead><tr><th>Fecha</th><th>Comprobante</th><th class="r">Unidades</th><th class="r">Importe</th></tr></thead><tbody>${comps}
    <tr class="tot"><td colspan="2">TOTAL</td><td class="r">${uni.toLocaleString("es-AR")} u.</td><td class="r">${fmt(tot)}</td></tr></tbody></table></div></section>`;
  renderArt("internos");
}

const sDias = SAL.dias.map(d => ({ fecha: parseDate(d[0]), acc: d[1], tot: d[2], n: d[3] }));
const SHASTA = parseDate(SAL.hasta);
const sLines = SAL.lines.map(l => ({ fecha: parseDate(l[0]), cod: l[1], art: l[2], uni: l[3], imp: l[4], n: l[5] }));
AST.salon = { el: "sart", lines: () => sLines, per: CUR_M, cfrom: "", cto: "", q: "", title: "Ventas del salón por artículo", sub: "Botellas y productos vendidos en el salón (cajas de 6 convertidas a unidades)" };
const sst = { per: "mes" };
function sRange() {
  const ref = SHASTA, y = ref.getFullYear(), m = ref.getMonth();
  if (sst.per === "mes") return { from: new Date(y, m, 1), to: ref, label: `${MESES_L[m]} al ${ddmm(ref)}`, prev: { from: new Date(y, m - 1, 1), to: new Date(y, m - 1, ref.getDate()) }, prevLabel: `${MESES_L[(m + 11) % 12]} al mismo día` };
  if (sst.per === "anterior") return { from: new Date(y, m - 1, 1), to: new Date(y, m, 0), label: MESES_L[(m + 11) % 12], prev: { from: new Date(y, m - 2, 1), to: new Date(y, m - 1, 0) }, prevLabel: MESES_L[(m + 10) % 12] };
  if (sst.per === "3m") return { from: new Date(y, m - 2, 1), to: ref, label: "últimos 3 meses", prev: { from: new Date(y, m - 5, 1), to: new Date(y, m - 2, 0) }, prevLabel: "los 3 meses anteriores" };
  return { from: new Date(y, 0, 1), to: ref, label: `todo ${y}`, prev: { from: new Date(y - 1, 0, 1), to: new Date(y - 1, m, ref.getDate()) }, prevLabel: `${y - 1} a la misma fecha` };
}
function renderSalon() {
  if ($("smphasta")) $("smphasta").textContent = SAL.mpHasta;
  $("sper").innerHTML = FPER.map(([k, l]) => `<button class="chip ${sst.per === k ? "on" : ""}" data-p="${k}">${l}</button>`).join("");
  $("sper").querySelectorAll(".chip").forEach(b => b.onclick = () => { sst.per = b.dataset.p; renderSalon(); });
  const r = sRange(), ds = sDias.filter(d => inR(d.fecha, r));
  const tot = sumBy(ds, d => d.tot), n = sumBy(ds, d => d.n), ef = sumBy(ds.filter(d => d.acc === "E"), d => d.tot), mp = sumBy(ds.filter(d => d.acc === "M"), d => d.tot), ot = tot - ef - mp;
  const prev = sumBy(sDias.filter(d => inR(d.fecha, r.prev)), d => d.tot), delta = pct(tot, prev);
  const dias = new Set(ds.map(d => d.fecha.getTime())).size;
  $("skpis").innerHTML = `
    <div class="kpi"><div class="kl">Facturado en ${esc(r.label)}</div><div class="kv">${fmt(tot)}</div></div>
    <div class="kpi ${delta == null ? "" : delta >= 0 ? "g" : "rd"}"><div class="kl">Contra ${esc(r.prevLabel)}</div><div class="kv">${delta == null ? "–" : (delta >= 0 ? "▲ " : "▼ ") + Math.abs(delta) + " %"}</div><div class="ksub">${fmt(prev)}</div></div>
    <div class="kpi"><div class="kl">Promedio por día (${dias} días con ventas)</div><div class="kv">${fmt(dias ? tot / dias : 0)}</div></div>
    <div class="kpi"><div class="kl">Facturas · ticket promedio</div><div class="kv">${n.toLocaleString("es-AR")} · ${fmt(n ? tot / n : 0).replace(",00", "")}</div></div>`;
  // split efectivo / MP
  const pc = v => tot ? Math.round(v / tot * 100) : 0;
  const split = `<section><h2>Cómo se cobró</h2><div class="h2sub">${esc(r.label)}</div><div class="card splitcard">
    <div class="splitbar"><span class="se" style="width:${ef / (tot || 1) * 100}%"></span><span class="sm" style="width:${mp / (tot || 1) * 100}%"></span><span class="so" style="width:${ot / (tot || 1) * 100}%"></span></div>
    <div class="splitleg"><div><span class="dot se"></span>Efectivo <b>${fmt(ef)}</b> <span class="muted">(${pc(ef)} %)</span></div><div><span class="dot sm"></span>Mercado Pago <b>${fmt(mp)}</b> <span class="muted">(${pc(mp)} %)</span></div><div><span class="dot so"></span>Otros medios <b>${fmt(ot)}</b> <span class="muted">(${pc(ot)} %)</span></div></div>
    <div class="note det">«Otros medios»: facturas que no aparecen en las cajas Efectivo Turismo ni Mercado Pago Turismo. La caja de Mercado Pago empieza en abril, así que de enero a marzo casi todo lo que no fue efectivo cae acá.</div></div></section>`;
  // bars last 12 months stacked
  const months = []; for (let k = ym(SHASTA) - 11; k <= ym(SHASTA); k++) months.push(k);
  const vals = months.map(k => { const xs = sDias.filter(d => ym(d.fecha) === k); return ["E", "M", "O"].map(a => sumBy(xs.filter(d => d.acc === a), d => d.tot)); });
  const max = Math.max(...vals.map(v => v[0] + v[1] + v[2]), 1);
  const bars = months.map((k, i) => { const [e, m2, o] = vals[i], t = e + m2 + o; return `<div class="bar" title="${MESES_L[k % 12]}: ${fmt(t)}"><div class="bv">${fmtM(t)}</div><div class="bcol"><div class="bstack" style="height:${Math.max(2, t / max * 100)}%"><span class="so" style="flex:${o}"></span><span class="sm" style="flex:${m2}"></span><span class="se" style="flex:${e}"></span></div></div><div class="bl">${MESES[k % 12]}${k === ym(SHASTA) ? "*" : ""}</div></div>`; }).join("");
  // monthly table current year
  const y = SHASTA.getFullYear(); const rows = [];
  for (let mm = 0; mm <= SHASTA.getMonth(); mm++) { const xs = sDias.filter(d => d.fecha.getFullYear() === y && d.fecha.getMonth() === mm); const e = sumBy(xs.filter(d => d.acc === "E"), d => d.tot), mp2 = sumBy(xs.filter(d => d.acc === "M"), d => d.tot), t = sumBy(xs, d => d.tot), c = sumBy(xs, d => d.n); rows.push(`<tr><td>${MESES_L[mm][0].toUpperCase() + MESES_L[mm].slice(1)}</td><td class="r hide-sm">${fmt(e)}</td><td class="r hide-sm">${fmt(mp2)}</td><td class="r hide-sm">${fmt(t - e - mp2)}</td><td class="r strong">${fmt(t)}</td><td class="r hide-xs">${c}</td><td class="r hide-sm">${fmt(c ? t / c : 0)}</td></tr>`); }
  const ty = sDias.filter(d => d.fecha.getFullYear() === y);
  $("scontent").innerHTML = split + `<section><h2>Últimos 12 meses</h2><div class="h2sub">Según cómo se cobró. * mes en curso.</div>
    <div class="card chartcard"><div class="bars">${bars}</div><div class="splitleg c"><div><span class="dot se"></span>Efectivo</div><div><span class="dot sm"></span>Mercado Pago</div><div><span class="dot so"></span>Otros medios</div></div></div></section>
    <section class="det"><h2>Mes a mes ${y}</h2><div class="card"><table class="sum"><thead><tr><th>Mes</th><th class="r hide-sm">Efectivo</th><th class="r hide-sm">Mercado Pago</th><th class="r hide-sm">Otros medios</th><th class="r">Total</th><th class="r hide-xs">Facturas</th><th class="r hide-sm">Ticket prom.</th></tr></thead><tbody>${rows.join("")}
    <tr class="tot"><td>TOTAL ${y}</td><td class="r hide-sm">${fmt(sumBy(ty.filter(d => d.acc === "E"), d => d.tot))}</td><td class="r hide-sm">${fmt(sumBy(ty.filter(d => d.acc === "M"), d => d.tot))}</td><td class="r hide-sm">${fmt(sumBy(ty.filter(d => d.acc === "O"), d => d.tot))}</td><td class="r">${fmt(sumBy(ty, d => d.tot))}</td><td class="r hide-xs">${sumBy(ty, d => d.n)}</td><td class="hide-sm"></td></tr></tbody></table></div></section>`;
}

// =================== CONSOLIDADO ===================
const cst2 = { per: "mes" };
function renderConsol() {
  $("cper2").innerHTML = FPER.map(([k, l]) => `<button class="chip ${cst2.per === k ? "on" : ""}" data-p="${k}">${l}</button>`).join("");
  $("cper2").querySelectorAll(".chip").forEach(b => b.onclick = () => { cst2.per = b.dataset.p; renderConsol(); });
  const save = fst.per; fst.per = cst2.per; const r = fRange(); fst.per = save;
  const dist = rr => sumBy(fComps.filter(c => inR(c.fecha, rr)), c => c.tot), sal = rr => sumBy(sDias.filter(d => inR(d.fecha, rr)), d => d.tot);
  const d = dist(r), s = sal(r), t = d + s, pv = r.prev ? dist(r.prev) + sal(r.prev) : null, delta = pv != null ? pct(t, pv) : null;
  $("ckpis2").innerHTML = `
    <div class="kpi big2"><div class="kl">Facturación total · ${esc(r.label)}</div><div class="kv">${fmt(t)}</div><div class="ksub">${delta == null ? "" : (delta >= 0 ? "▲ " : "▼ ") + Math.abs(delta) + " % contra " + esc(r.prevLabel)}</div></div>
    <div class="kpi"><div class="kl">Distribución</div><div class="kv">${fmt(d)}</div><div class="ksub">${t ? Math.round(d / t * 100) : 0} % del total</div></div>
    <div class="kpi"><div class="kl">Salón</div><div class="kv">${fmt(s)}</div><div class="ksub">${t ? Math.round(s / t * 100) : 0} % del total</div></div>`;
  const first = Math.min(...fComps.map(c => ym(c.fecha)));
  const months = []; for (let k = first; k <= ym(FHASTA); k++) months.push(k);
  const vals = months.map(k => [sumBy(fComps.filter(c => ym(c.fecha) === k), c => c.tot), sumBy(sDias.filter(x => ym(x.fecha) === k), x => x.tot)]);
  const max = Math.max(...vals.map(v => v[0] + v[1]), 1);
  const bars = months.map((k, i) => { const [a, b] = vals[i], tt = a + b; return `<div class="bar"><div class="bv">${fmtM(tt)}</div><div class="bcol"><div class="bstack" style="height:${Math.max(2, tt / max * 100)}%"><span class="cs" style="flex:${b}"></span><span class="cd" style="flex:${a}"></span></div></div><div class="bl">${MESES[k % 12]}${k === ym(FHASTA) ? "*" : ""}</div></div>`; }).join("");
  const rows = months.map((k, i) => { const [a, b] = vals[i]; return `<tr><td>${MESES_L[k % 12][0].toUpperCase() + MESES_L[k % 12].slice(1)} ${Math.floor(k / 12)}</td><td class="r">${fmt(a)}</td><td class="r">${fmt(b)}</td><td class="r strong">${fmt(a + b)}</td><td class="r hide-xs muted">${a + b ? Math.round(b / (a + b) * 100) : 0} %</td></tr>`; }).join("");
  $("ccontent2").innerHTML = `<section><h2>Facturación por mes</h2><div class="h2sub">Distribución (abajo) y Salón (arriba), desde que hay datos de distribución. * mes en curso.</div>
    <div class="card chartcard"><div class="bars">${bars}</div><div class="splitleg c"><div><span class="dot cd"></span>Distribución</div><div><span class="dot cs"></span>Salón</div></div></div></section>
    <section class="det"><h2>Mes a mes</h2><div class="card"><table class="sum"><thead><tr><th>Mes</th><th class="r">Distribución</th><th class="r">Salón</th><th class="r">Total</th><th class="r hide-xs">% Salón</th></tr></thead><tbody>${rows}
    <tr class="tot"><td>TOTAL</td><td class="r">${fmt(sumBy(vals, v => v[0]))}</td><td class="r">${fmt(sumBy(vals, v => v[1]))}</td><td class="r">${fmt(sumBy(vals, v => v[0] + v[1]))}</td><td class="hide-xs"></td></tr></tbody></table></div></section>`;
}

const cliOf = {}; FACT.comps.forEach(c => cliOf[c[1]] = c[2] || c[1]);
const pLines = [...fLines.map(l => ({ ...l, who: vendOf[l.cod] || "Sin vendedor", canal: "D" })), ...sLines.map(l => ({ ...l, who: "SALÓN", canal: "S" }))];
const pst = { per: CUR_M, cfrom: "", cto: "", q: "", who: "__ALL__", sel: [] };
function renderCProd() {
  const cont = $("cprod"); if (!cont) return;
  const months = [...new Set(pLines.map(l => ym(l.fecha)).concat(CUR_K))].sort((a, b) => a - b);
  const r = artRange(pst);
  const inP = pLines.filter(l => (!r.from || l.fecha >= r.from) && (!r.to || l.fecha <= r.to));
  const whos = ["SALÓN", ...[...new Set(fLines.map(l => vendOf[l.cod] || "Sin vendedor"))].sort()];
  const ls = pst.who === "__ALL__" ? inP : inP.filter(l => l.who === pst.who);
  const agg = new Map(); ls.forEach(l => { const p = agg.get(l.art) || { art: l.art, d: 0, s: 0, imp: 0 }; p[l.canal === "D" ? "d" : "s"] += l.uni; p.imp += l.imp; agg.set(l.art, p); });
  const rows = [...agg.values()].map(p => ({ ...p, u: p.d + p.s })).sort((a, b) => b.u - a.u);
  const max = Math.max(...rows.map(p => p.u), 1), totU = sumBy(rows, p => p.u) || 1;
  const q = norm(pst.q); const shown = q ? rows.filter(p => norm(p.art).includes(q)) : rows;
  const chips = [["todo", "Todo"], ...months.map(k => ["m:" + k, MESES[k % 12]]), ["custom", "Personalizado"]];
  const sel = pst.sel;
  // quién vendió (productos elegidos o todos)
  const sl = inP.filter(l => !sel.length || sel.includes(l.art));
  const bw = new Map(); sl.forEach(l => { const p = bw.get(l.who) || { who: l.who, u: 0, imp: 0 }; p.u += l.uni; p.imp += l.imp; bw.set(l.who, p); });
  const wrows = [...bw.values()].sort((a, b) => b.u - a.u), wtot = sumBy(wrows, p => p.u) || 1, wmax = Math.max(...wrows.map(p => p.u), 1);
  const bc = new Map(); sl.filter(l => l.canal === "D" && (pst.who === "__ALL__" || l.who === pst.who)).forEach(l => { const k = l.cod; const p = bc.get(k) || { cli: cliOf[k], vend: l.who, u: 0, imp: 0 }; p.u += l.uni; p.imp += l.imp; bc.set(k, p); });
  const crows = [...bc.values()].sort((a, b) => b.u - a.u).slice(0, 15);
  const selTxt = sel.length ? sel.map(a => `<span class="tag">${esc(a)}<button data-x="${esc(a)}" title="Quitar">×</button></span>`).join("") + `<button class="linkbtn" id="psclr">Quitar filtro</button>` : `<span class="muted">Todos los productos. Tildá uno o más en la tabla para ver quién los vendió.</span>`;
  cont.innerHTML = `<section class="det"><div class="sechead"><div><h2>Ranking de productos</h2><div class="h2sub">Distribución + salón, en unidades — ${esc(r.label)}</div></div></div>
    <div class="tools"><input class="search" type="search" placeholder="Buscar producto" value="${esc(pst.q)}">
      <div class="chips"><span class="lbl">Mes:</span><span class="chips">${chips.map(([k, l]) => `<button class="chip pper ${pst.per === k ? "on" : ""}" data-p="${k}">${l}</button>`).join("")}
      ${pst.per === "custom" ? `<span class="crange"><label>Desde <input type="date" data-f="cfrom" value="${esc(pst.cfrom)}"></label><label>Hasta <input type="date" data-f="cto" value="${esc(pst.cto)}"></label></span>` : ""}</span></div></div>
    <div class="tools"><div class="chips"><span class="lbl">Vendido por:</span><span class="chips">${[["__ALL__", "Todos"], ...whos.map(w => [w, w === "SALÓN" ? "Salón" : w])].map(([k, l]) => `<button class="chip pwho ${pst.who === k ? "on" : ""}" data-w="${esc(k)}">${esc(l)}</button>`).join("")}</span></div></div>
    <div class="card"><table class="arttab"><thead><tr><th class="c"></th><th class="c">#</th><th>Producto</th><th class="r hide-sm">Distribución</th><th class="r hide-sm">Salón</th><th class="r">Total unidades</th><th class="r hide-xs">% del total</th><th class="r hide-sm">Importe sin imp.</th></tr></thead><tbody>
    ${shown.map(p => `<tr class="${sel.includes(p.art) ? "selrow" : ""}"><td class="c"><input type="checkbox" class="psel" data-a="${esc(p.art)}" ${sel.includes(p.art) ? "checked" : ""}></td><td class="c rn">${rows.indexOf(p) + 1}</td><td><div class="rname">${esc(p.art)}</div><div class="rbar"><span style="width:${p.u / max * 100}%"></span></div></td>
      <td class="r hide-sm">${p.d ? p.d.toLocaleString("es-AR") : "–"}</td><td class="r hide-sm">${p.s ? p.s.toLocaleString("es-AR") : "–"}</td><td class="r strong">${p.u.toLocaleString("es-AR")}</td><td class="r hide-xs muted">${(p.u / totU * 100).toLocaleString("es-AR", { maximumFractionDigits: 1 })} %</td><td class="r hide-sm">${fmt(p.imp)}</td></tr>`).join("") || `<tr><td colspan="8" class="empty">Sin ventas en el período.</td></tr>`}
    <tr class="tot"><td></td><td></td><td>TOTAL (${rows.length} productos)</td><td class="r hide-sm">${sumBy(rows, p => p.d).toLocaleString("es-AR")}</td><td class="r hide-sm">${sumBy(rows, p => p.s).toLocaleString("es-AR")}</td><td class="r">${sumBy(rows, p => p.u).toLocaleString("es-AR")}</td><td class="r hide-xs">100 %</td><td class="r hide-sm">${fmt(sumBy(rows, p => p.imp))}</td></tr></tbody></table></div>
  </section>
  <section class="det" id="quien"><h2>¿Quién los vendió?</h2><div class="h2sub">${esc(r.label)}</div>
    <div class="selbar">${selTxt}</div>
    <div class="grid2"><div class="card"><table class="arttab"><thead><tr><th>Vendedor / canal</th><th class="r">Unidades</th><th class="r hide-xs">%</th><th class="r hide-sm">Importe sin imp.</th></tr></thead><tbody>
      ${wrows.map(w => `<tr><td><div class="rname">${esc(w.who === "SALÓN" ? "Salón turismo" : w.who)}</div><div class="rbar"><span style="width:${w.u / wmax * 100}%"></span></div></td><td class="r strong">${w.u.toLocaleString("es-AR")}</td><td class="r hide-xs muted">${(w.u / wtot * 100).toLocaleString("es-AR", { maximumFractionDigits: 1 })} %</td><td class="r hide-sm">${fmt(w.imp)}</td></tr>`).join("") || `<tr><td colspan="4" class="empty">Nadie vendió estos productos en el período.</td></tr>`}
      </tbody></table></div>
      <div class="card"><table class="arttab"><thead><tr><th>Principales clientes (distribución)</th><th class="r">Unidades</th><th class="r hide-sm">Importe sin imp.</th></tr></thead><tbody>
      ${crows.map(c => `<tr><td><div class="rname">${esc(c.cli)}</div><div class="h2sub">${esc(c.vend)}</div></td><td class="r strong">${c.u.toLocaleString("es-AR")}</td><td class="r hide-sm">${fmt(c.imp)}</td></tr>`).join("") || `<tr><td colspan="3" class="empty">Sin ventas a clientes de distribución.</td></tr>`}
      </tbody></table></div></div>
  </section>`;
  const re = () => renderCProd();
  cont.querySelectorAll(".pper").forEach(b => b.onclick = () => { pst.per = b.dataset.p; if (pst.per === "custom" && !pst.cfrom && !pst.cto) { pst.cfrom = isoD(new Date(FHASTA.getFullYear(), FHASTA.getMonth(), 1)); pst.cto = isoD(FHASTA); } re(); });
  cont.querySelectorAll(".pwho").forEach(b => b.onclick = () => { pst.who = b.dataset.w; re(); });
  cont.querySelectorAll("input[type=date]").forEach(i => i.onchange = () => { pst[i.dataset.f] = i.value; re(); });
  cont.querySelectorAll(".psel").forEach(c => c.onchange = () => { const a = c.dataset.a; pst.sel = c.checked ? [...pst.sel, a] : pst.sel.filter(x => x !== a); re(); });
  cont.querySelectorAll(".tag button").forEach(b => b.onclick = () => { pst.sel = pst.sel.filter(x => x !== b.dataset.x); re(); });
  const clr = $("psclr"); if (clr) clr.onclick = () => { pst.sel = []; re(); };
  const sb = cont.querySelector("input.search");
  sb.oninput = () => { pst.q = sb.value; const pos = sb.selectionStart; re(); const n = $("cprod").querySelector("input.search"); n.focus(); n.setSelectionRange(pos, pos); };
}

// ---- Facturación distribución
function xlsArt(st, lines, title) {
  const r = artRange(st), ls = lines.filter(l => (!r.from || l.fecha >= r.from) && (!r.to || l.fecha <= r.to));
  const agg = new Map(); ls.forEach(l => { const p = agg.get(l.art) || [0, 0]; p[0] += l.uni; p[1] += l.imp; agg.set(l.art, p); });
  const rows = [...agg.entries()].sort((a, b) => b[1][0] - a[1][0]), tu = sumBy(rows, x => x[1][0]) || 1;
  const COD = FACT.codigos || {};
  const out = rows.map(([a, [u, i]], ix) => ({ c: [ix + 1, COD[a] || "", a, u, u / tu, i] }));
  out.push({ k: "tot", c: [null, "", `TOTAL (${rows.length} artículos)`, sumBy(rows, x => x[1][0]), 1, sumBy(rows, x => x[1][1])] });
  return { name: "Artículos", title, sub: "Período: " + r.label + " — unidades (cajas × botellas por caja)",
    columns: [{ h: "#", w: 6, t: "int", sum: false }, { h: "Código", w: 17 }, { h: "Artículo", w: 44 }, { h: "Unidades", w: 14, t: "int" }, { h: "% del total", w: 12, t: "pct", sum: false }, { h: "Importe sin impuestos", w: 22, t: "money" }], rows: out, note: NOTE_MANUAL };
}
function xlsDetArt(st, lines, cs) {
  const COD = FACT.codigos || {}, porN = new Map(fComps.map(c => [c.n, c]));
  const ok = new Set(cs.map(c => c.n));
  const ls = lines.filter(l => ok.has(l.n)).sort((a, b) => a.fecha - b.fecha || String(a.n).localeCompare(String(b.n)));
  const rows = ls.map(l => { const c = porN.get(l.n) || {}; return { c: [dOnly(l.fecha), l.n, c.cli || l.cod, c.vend || "", COD[l.art] || "", l.art, l.uni, l.imp] }; });
  rows.push({ k: "tot", c: [null, `TOTAL (${ls.length} renglones)`, "", "", "", "", sumBy(ls, l => l.uni), sumBy(ls, l => l.imp)] });
  return { name: "Detalle por artículo", title: "Facturación distribución — detalle por comprobante y artículo", sub: fRange().label + " — mismos comprobantes que la hoja «Comprobantes», con código de artículo",
    columns: [{ h: "Fecha", w: 12, t: "date" }, { h: "Comprobante", w: 18 }, { h: "Cliente", w: 34 }, { h: "Vendedor", w: 20 }, { h: "Código", w: 17 }, { h: "Artículo", w: 42 }, { h: "Unidades", w: 12, t: "int" }, { h: "Importe sin impuestos", w: 20, t: "money" }], rows, note: NOTE_MANUAL };
}
function xlsFact(full) {
  const save = fst.per, saveA = AST.ventas.per; if (full) { fst.per = "anio"; AST.ventas.per = "todo"; }
  const r = fRange(), cs = fFiltered(r).slice().sort((a, b) => a.fecha - b.fecha);
  const vtxt = fst.vend === "__ALL__" ? "todos los vendedores" : fst.vend;
  const rows = cs.map(c => ({ c: [dOnly(c.fecha), c.cli, c.cod, c.vend, c.t, c.n, c.tot] }));
  rows.push({ k: "tot", c: [null, `TOTAL (${cs.length} comprobantes)`, "", "", "", "", sumBy(cs, c => c.tot)] });
  const byV = new Map(); cs.forEach(c => { const p = byV.get(c.vend) || [0, 0]; p[0]++; p[1] += c.tot; byV.set(c.vend, p); });
  const vrows = [...byV.entries()].sort((a, b) => b[1][1] - a[1][1]).map(([v, [n, t]]) => ({ c: [v, n, t] }));
  vrows.push({ k: "tot", c: ["TOTAL", cs.length, sumBy(cs, c => c.tot)] });
  const byC = new Map(); cs.forEach(c => { const p = byC.get(c.cod) || [c.cli, c.vend, 0, 0]; p[2]++; p[3] += c.tot; byC.set(c.cod, p); });
  const crows = [...byC.values()].sort((a, b) => b[3] - a[3]).map(x => ({ c: x }));
  crows.push({ k: "tot", c: ["TOTAL", "", cs.length, sumBy(cs, c => c.tot)] });
  const months = []; for (let k = Math.min(...fComps.map(c => ym(c.fecha))); k <= ym(FHASTA); k++) months.push(k);
  const mrows = months.map(k => { const x = fComps.filter(c => ym(c.fecha) === k && (fst.vend === "__ALL__" || c.vend === fst.vend)); return { c: [MESES_L[k % 12][0].toUpperCase() + MESES_L[k % 12].slice(1) + " " + Math.floor(k / 12), x.length, sumBy(x, c => c.tot)] }; });
  mrows.push({ k: "tot", c: ["TOTAL", null, null] });
  const sheets = [
    { name: "Comprobantes", title: "Facturación distribución — comprobantes", sub: `${r.label} — ${vtxt}. Sin SALON TURISMO (cliente interno)`,
      kpis: [["Facturado", sumBy(cs, c => c.tot)], ["Comprobantes", cs.length, "int"]],
      columns: [{ h: "Fecha", w: 12, t: "date" }, { h: "Cliente", w: 34 }, { h: "Código", w: 10 }, { h: "Vendedor", w: 20 }, { h: "Tipo", w: 7 }, { h: "Número", w: 18 }, { h: "Importe total", w: 18, t: "money" }], rows, note: "Las notas de crédito restan. " + NOTE_MANUAL },
    { name: "Por vendedor", title: "Facturación distribución — por vendedor", sub: r.label, columns: [{ h: "Vendedor", w: 26 }, { h: "Comprobantes", w: 14, t: "int" }, { h: "Facturado", w: 20, t: "money" }], rows: vrows },
    { name: "Por cliente", title: "Facturación distribución — por cliente", sub: `${r.label} — ${vtxt}`, columns: [{ h: "Cliente", w: 34 }, { h: "Vendedor", w: 20 }, { h: "Comprobantes", w: 14, t: "int" }, { h: "Facturado", w: 20, t: "money" }], rows: crows },
    { name: "Por mes", title: "Facturación distribución — por mes", sub: vtxt, columns: [{ h: "Mes", w: 18 }, { h: "Comprobantes", w: 14, t: "int" }, { h: "Facturado", w: 20, t: "money" }], rows: mrows },
    xlsArt(AST.ventas, fLines, "Facturación distribución — ventas por artículo"),
    xlsDetArt(AST.ventas, fLines, cs),
  ];
  fst.per = save; AST.ventas.per = saveA;
  return sheets;
}
function xlsInternos() {
  const cs = iComps.slice().sort((a, b) => a.fecha - b.fecha);
  const rows = cs.map(c => ({ c: [dOnly(c.fecha), c.n, c.tot] })); rows.push({ k: "tot", c: [null, "TOTAL", sumBy(cs, c => c.tot)] });
  return [{ name: "Comprobantes", title: "Movimientos internos al salón (SALON TURISMO)", sub: "Mercadería que pasa de la bodega al salón — no se cobra",
    columns: [{ h: "Fecha", w: 12, t: "date" }, { h: "Comprobante", w: 20 }, { h: "Importe", w: 18, t: "money" }], rows },
    xlsArt(AST.internos, iLines, "Movimientos internos — unidades por artículo")];
}
// ---- Salón
function xlsSalon(full) {
  const save = sst.per, saveA = AST.salon.per; if (full) { sst.per = "anio"; AST.salon.per = "todo"; }
  const r = sRange(), ds = sDias.filter(d => inR(d.fecha, r));
  const byDay = new Map(); ds.forEach(d => { const k = d.fecha.getTime(); const p = byDay.get(k) || [d.fecha, 0, 0, 0, 0]; p["EMO".indexOf(d.acc) + 1] += d.tot; p[4] += d.n; byDay.set(k, p); });
  const drows = [...byDay.values()].sort((a, b) => a[0] - b[0]).map(p => ({ c: [dOnly(p[0]), p[1], p[2], p[3], p[1] + p[2] + p[3], p[4]] }));
  drows.push({ k: "tot", c: [null] });
  const y = SHASTA.getFullYear(), mrows = [];
  for (let mm = 0; mm <= SHASTA.getMonth(); mm++) { const xs = sDias.filter(d => d.fecha.getFullYear() === y && d.fecha.getMonth() === mm), g = a => sumBy(xs.filter(d => d.acc === a), d => d.tot);
    mrows.push({ c: [MESES_L[mm][0].toUpperCase() + MESES_L[mm].slice(1), g("E"), g("M"), g("O"), sumBy(xs, d => d.tot), sumBy(xs, d => d.n)] }); }
  mrows.push({ k: "tot", c: ["TOTAL " + y] });
  const cols = [{ h: "Efectivo", w: 18, t: "money" }, { h: "Mercado Pago", w: 18, t: "money" }, { h: "Otros medios", w: 18, t: "money" }, { h: "Total", w: 18, t: "money" }, { h: "Facturas", w: 11, t: "int" }];
  const sheets = [
    { name: "Mes a mes", title: "Facturación salón — mes a mes " + y, sub: "Otros medios = facturas que no figuran en las cajas Efectivo Turismo ni Mercado Pago Turismo", columns: [{ h: "Mes", w: 14 }, ...cols], rows: mrows, note: NOTE_MANUAL },
    { name: "Por día", title: "Facturación salón — por día", sub: r.label, kpis: [["Facturado", sumBy(ds, d => d.tot)], ["Facturas", sumBy(ds, d => d.n), "int"]], columns: [{ h: "Fecha", w: 12, t: "date" }, ...cols], rows: drows, note: NOTE_MANUAL },
    xlsArt(AST.salon, sLines, "Facturación salón — ventas por artículo"),
  ];
  sst.per = save; AST.salon.per = saveA;
  return sheets;
}
// ---- Consolidado
function xlsConsol(full) {
  const saveP = pst.per, saveW = pst.who, saveS = pst.sel; if (full) { pst.per = "todo"; pst.who = "__ALL__"; pst.sel = []; }
  const first = Math.min(...fComps.map(c => ym(c.fecha))), months = []; for (let k = first; k <= ym(FHASTA); k++) months.push(k);
  const mrows = months.map(k => { const a = sumBy(fComps.filter(c => ym(c.fecha) === k), c => c.tot), b = sumBy(sDias.filter(x => ym(x.fecha) === k), x => x.tot);
    return { c: [MESES_L[k % 12][0].toUpperCase() + MESES_L[k % 12].slice(1) + " " + Math.floor(k / 12), a, b, a + b, a + b ? b / (a + b) : 0] }; });
  mrows.push({ k: "tot", c: ["TOTAL", undefined, undefined, undefined, null] });
  const r = artRange(pst), inP = pLines.filter(l => (!r.from || l.fecha >= r.from) && (!r.to || l.fecha <= r.to));
  const ls = pst.who === "__ALL__" ? inP : inP.filter(l => l.who === pst.who);
  const agg = new Map(); ls.forEach(l => { const p = agg.get(l.art) || [0, 0, 0]; p[l.canal === "D" ? 0 : 1] += l.uni; p[2] += l.imp; agg.set(l.art, p); });
  const prows = [...agg.entries()].sort((a, b) => (b[1][0] + b[1][1]) - (a[1][0] + a[1][1])).map(([a, p], i) => ({ c: [i + 1, a, p[0], p[1], p[0] + p[1], p[2]] }));
  prows.push({ k: "tot", c: [null, "TOTAL"] });
  const sl = inP.filter(l => !pst.sel.length || pst.sel.includes(l.art));
  const bw = new Map(); sl.forEach(l => { const p = bw.get(l.who) || [0, 0]; p[0] += l.uni; p[1] += l.imp; bw.set(l.who, p); });
  const wrows = [...bw.entries()].sort((a, b) => b[1][0] - a[1][0]).map(([w, p]) => ({ c: [w === "SALÓN" ? "Salón turismo" : w, p[0], p[1]] }));
  wrows.push({ k: "tot", c: ["TOTAL"] });
  const bc = new Map(); sl.filter(l => l.canal === "D").forEach(l => { const p = bc.get(l.cod) || [cliOf[l.cod], l.who, 0, 0]; p[2] += l.uni; p[3] += l.imp; bc.set(l.cod, p); });
  const crows = [...bc.values()].sort((a, b) => b[2] - a[2]).map(x => ({ c: x })); crows.push({ k: "tot", c: ["TOTAL", ""] });
  const selTxt = pst.sel.length ? "Productos: " + pst.sel.join(", ") : "Todos los productos";
  const out = [
    { name: "Mes a mes", title: "Facturación consolidada — distribución + salón", sub: "Distribución sin movimientos internos al salón", columns: [{ h: "Mes", w: 18 }, { h: "Distribución", w: 20, t: "money" }, { h: "Salón", w: 20, t: "money" }, { h: "Total", w: 20, t: "money" }, { h: "% salón", w: 11, t: "pct", sum: false }], rows: mrows, note: NOTE_MANUAL },
    { name: "Productos", title: "Ranking de productos — distribución + salón", sub: `${r.label} — vendido por: ${pst.who === "__ALL__" ? "todos" : pst.who}`,
      columns: [{ h: "#", w: 6, t: "int", sum: false }, { h: "Producto", w: 44 }, { h: "Distribución (u.)", w: 16, t: "int" }, { h: "Salón (u.)", w: 14, t: "int" }, { h: "Total unidades", w: 16, t: "int" }, { h: "Importe sin impuestos", w: 22, t: "money" }], rows: prows, note: NOTE_MANUAL },
    { name: "Quién lo vendió", title: "¿Quién vendió?", sub: `${r.label} — ${selTxt}`, columns: [{ h: "Vendedor / canal", w: 28 }, { h: "Unidades", w: 14, t: "int" }, { h: "Importe sin impuestos", w: 22, t: "money" }], rows: wrows },
    { name: "Clientes", title: "Clientes de distribución que compraron", sub: `${r.label} — ${selTxt}`, columns: [{ h: "Cliente", w: 36 }, { h: "Vendedor", w: 20 }, { h: "Unidades", w: 14, t: "int" }, { h: "Importe sin impuestos", w: 22, t: "money" }], rows: crows },
  ];
  pst.per = saveP; pst.who = saveW; pst.sel = saveS;
  return out;
}
    return {
      raiz: r => { ROOT = r; },
      renderFact, renderInternos, renderSalon, renderConsol, renderCProd, renderArt,
      xls: { facturacion: full => [xlsFact(full), "Facturación distribución"], internos: () => [xlsInternos(), "Movimientos internos al salón"],
        salon: full => [xlsSalon(full), "Facturación salón"], consolidado: full => [xlsConsol(full), "Facturación consolidada"] }
    };
  }

  /* ---------- Acuerdo Totals ---------- */
  function motorTotals(TOT, TDET) {
    let ROOT = null;
    const $ = id => ROOT.getElementById(id);
const tst = { mes: ((TOT.meses.find(m => m.enCurso) || TOT.meses[TOT.meses.length - 1]) || {}).id || "__ALL__" };
const botEq = v => Math.round(v / 2250).toLocaleString("es-AR");
// botellas que quedan (o que sobran de más) = crédito en botellas − botellas retiradas
// Si sobró crédito y el crédito es en botellas (desde nov-2026): botellas del crédito − retiradas.
// Si no (meses viejos con crédito en pesos, o excedente): equivalente aproximado ÷ $ 2.250.
const botPorU = m => !!(m && m.botSaldo > 0 && m.aEntregar && m.retiradas && m.aEntregar > m.retiradas);
const botU = m => botPorU(m) ? Math.round(m.aEntregar - m.retiradas).toLocaleString("es-AR") : "≈ " + botEq(Math.abs((m && m.botSaldo) || 0));
const botL = m => botPorU(m) ? " (crédito − retiradas)" : " (÷ $ 2.250 promedio)";
function tcBar() {
  const h = TOT.tcHist || [], t = h[h.length - 1], cur = TOT.meses.find(m => m.enCurso);
  if (!t) return "";
  const hi = (v, o) => v >= o ? "hi" : "";
  return `<div class="card tccard"><div class="tchead"><div><div class="tcl">Dólar oficial venta del ${t.fecha.slice(0, 5)} — se usa el más alto</div>
      <div class="tcv">$ ${t.usado.toLocaleString("es-AR")}</div></div>
    <div class="tcsrc"><div class="${hi(t.bna, t.dh)}"><span>Banco Nación (billete)</span><b>${t.bna ? "$ " + t.bna.toLocaleString("es-AR") : "–"}</b><small>${esc(t.bnaAct || "")}</small></div>
    <div class="${hi(t.dh, t.bna)}"><span>DolarHoy (oficial)</span><b>${t.dh ? "$ " + t.dh.toLocaleString("es-AR") : "–"}</b><small>${esc(t.dhAct || "")}</small></div></div></div>
    <div class="tcnote">${cur ? `Se aplica a <b>${esc(cur.label)} (en curso)</b>: USD 24.500 × $ ${cur.tc.toLocaleString("es-AR")} = <b>${fmt(cur.usdPesos)}</b>${cur.tcPlanilla && cur.tcPlanilla !== cur.tc ? ` (la planilla tenía $ ${cur.tcPlanilla.toLocaleString("es-AR")})` : ""}. ` : ""}Los meses cerrados usan el tipo de cambio de su conciliación. Se revisa cada 2 horas.</div>
    ${h.length > 1 ? `<details class="tchist det"><summary>Últimos días</summary><table class="sum"><thead><tr><th>Fecha</th><th class="r">Banco Nación</th><th class="r">DolarHoy</th><th class="r">Usado</th></tr></thead><tbody>${h.slice().reverse().map(x => `<tr><td>${x.fecha}</td><td class="r">${x.bna ? "$ " + x.bna.toLocaleString("es-AR") : "–"}</td><td class="r">${x.dh ? "$ " + x.dh.toLocaleString("es-AR") : "–"}</td><td class="r strong">$ ${x.usado.toLocaleString("es-AR")}</td></tr>`).join("")}</tbody></table></details>` : ""}</div>`;
}
function renderTotals() {
  const ms = TOT.meses;
  $("tcbar").innerHTML = tcBar();
  const pend = sumBy(ms, m => m.pendiente), pag = sumBy(TOT.pagos, p => p.monto), last = ms.filter(m => !m.enCurso).pop(), cur = ms.find(m => m.enCurso);
  const ret = sumBy(ms, m => m.retiros), retUsd = sumBy(ms, m => m.retiros / m.tc);
  $("tkpis").innerHTML = `
    <div class="kpi chk big"><div class="kl">Totals le debe a UNITUR</div><div class="kv">${fmt(pend)}</div><div class="ksub">${ms.filter(m => m.pendiente > 0).map(m => m.label).join(" + ")}</div></div>
    <div class="kpi"><div class="kl">Pagado por Totals (${TOT.pagos.length} pagos)</div><div class="kv">${fmt(pag)}</div></div>
    <div class="kpi"><div class="kl">Último mes conciliado: ${esc(last.label)}</div><div class="kv">${fmt(last.saldo)}</div><div class="ksub">${last.pendiente > 0 ? "Pendiente de pago" : "Pagado"}</div></div>
    ${cur ? `<div class="kpi"><div class="kl">${esc(cur.label)} en curso (al ${cur.hasta.slice(0, 5)})</div><div class="kv">${fmt(cur.saldo)}</div><div class="ksub">en dólares, más <b>${botU(cur)} botellas</b> sin retirar${botPorU(cur) ? ` <span class="gris">(≈ ${fmt((cur.aEntregar - cur.retiradas) * 2250)} a $ 2.250)</span>` : ` (${fmt(cur.botSaldo)})`}</div></div>` : ""}
    <div class="kpi"><div class="kl">Retiros de socios y gastos (${esc(ms[0].label)} a ${esc(ms[ms.length - 1].label)})</div><div class="kv">${fmt(ret)}</div><div class="ksub">≈ USD ${Math.round(retUsd).toLocaleString("es-AR")} de los ${(24500 * ms.length).toLocaleString("es-AR")} del período</div></div>`;
  $("ttabs").innerHTML = [["__ALL__", "Resumen"], ...ms.map(m => [m.id, m.label])].map(([k, l]) => `<button class="tab ${tst.mes === k ? "on" : ""}" data-m="${k}">${esc(l)}${k !== "__ALL__" ? (ms.find(x => x.id === k).enCurso ? ' <span class="tabbadge">en curso</span>' : ms.find(x => x.id === k).pendiente > 0 ? ' <span class="tabbadge warn">pend.</span>' : "") : ""}</button>`).join("");
  $("ttabs").querySelectorAll(".tab").forEach(b => b.onclick = () => { tst.mes = b.dataset.m; renderTotals(); });
  $("tcontent").innerHTML = tst.mes === "__ALL__" ? totResumen() : totMes(ms.find(m => m.id === tst.mes));
  if (tst.mes !== "__ALL__") dst.mes = tst.mes;
  renderTotDet();
}
function totComo() {
  return `<section><h2>Cómo funciona el acuerdo</h2><div class="steps3">
    <div class="step"><div class="stn">1</div><div><b>Dólares</b><p>Totals aporta <b>USD 25.000</b> por mes. Se descuentan primero <b>USD 500 de alquiler</b>: quedan <b>USD 24.500</b>, que se pasan a pesos al tipo de cambio de fin de mes. De ahí se descuentan los retiros de los socios.</p></div></div>
    <div class="step"><div class="stn">2</div><div><b>Botellas</b><p>Crédito de <b>30.000 botellas = $ 67.500.000</b> (precio promedio $ 2.250: G. Roble Malbec $ 1.800 y Chocovino $ 2.700). Se consume a precio de lista Totals. Si sobra, pasa al mes siguiente.</p></div></div>
    <div class="step"><div class="stn">3</div><div><b>Excedente</b><p>Si UNITUR retira más que el crédito, las botellas de más se pagan a <b>costo industrial</b> y se descuentan del saldo.</p></div></div>
  </div></section>`;
}
let _imput = null;
function imputacion() {
  if (_imput && _imput.src === TOT) return _imput.m;
  const ms = TOT.meses.filter(m => !m.enCurso), out = {}, rest = {};
  ms.forEach(m => { out[m.id] = { tot: 0, det: [], comp: [] }; rest[m.id] = Math.max(0, m.saldo); });
  // un mes con saldo negativo (UNITUR debía) compensa el mes siguiente con deuda
  ms.forEach((m, i) => { let c = m.saldo < 0 ? -m.saldo : 0;
    for (let j = i + 1; c > 0.004 && j < ms.length; j++) { const u = Math.min(c, rest[ms[j].id]); if (u > 0) { rest[ms[j].id] -= u; c -= u; out[ms[j].id].comp.push({ de: m.label, monto: u }); } } });
  const key = f => { const [d, mo, y] = f.split("/").map(Number); return y * 1e4 + mo * 100 + d; };
  const pagos = TOT.pagos.map((p, i) => ({ p, i })).sort((a, b) => key(a.p.fecha) - key(b.p.fecha) || a.i - b.i).map(x => x.p);
  let k = 0;
  for (const p of pagos) { let q = p.monto;
    for (; k < ms.length && q > 0.004; k++) { const id = ms[k].id, u = Math.min(q, rest[id]);
      if (u > 0.004) { rest[id] -= u; q -= u; out[id].tot += u; out[id].det.push({ fecha: p.fecha, medio: p.medio, monto: u }); }
      if (rest[id] > 0.004) break; } }
  _imput = { src: TOT, m: out }; return out;
}
function pagImp(m) { const x = imputacion()[m.id]; return x ? x.tot : 0; }
function medioCorto(s) { return String(s || "").replace(/^Transferencia a /i, "").replace(/Mercado Pago/i, "MP"); }
function celdaImp(m) {
  const x = imputacion()[m.id];
  if (!x || (!x.tot && !x.comp.length)) return '<td class="r muted">–</td>';
  const lin = x.det.map(d => `${d.fecha.slice(0, 5)} ${esc(medioCorto(d.medio))} <span class="nw">${fmt(d.monto)}</span>`).concat(x.comp.map(c => `Compensado con ${esc(c.de)} <span class="nw">${fmt(c.monto)}</span>`));
  return `<td class="r imp"><b class="in">${x.tot ? fmt(x.tot) : "–"}</b>${lin.map(l => `<span class="impl">${l}</span>`).join("")}</td>`;
}
function totResumen() {
  const ms = TOT.meses;
  const rows = ms.map(m => `<tr class="${m.pendiente > 0 ? "pendrow" : ""}"><td><button class="vlink" data-m="${m.id}">${esc(m.label)}</button><span class="code">TC $ ${m.tc.toLocaleString("es-AR")}</span></td>
    <td class="r">${fmt(m.usdPesos)}</td><td class="r out">− ${fmt(m.retiros)}</td><td class="r ${m.botSaldo < 0 ? "out" : "muted"}">${m.botSaldo < 0 ? "− " + fmt(-m.botSaldo) : m.botSaldo > 0 ? (m.enCurso ? fmt(m.botSaldo) : "+ " + fmt(m.botSaldo) + " ↪") + `<span class="code">${m.enCurso ? "sin usar · " : ""}${botU(m)} botellas</span>` : "–"}</td>
    <td class="r hide-sm">${m.pagosUnitur ? fmt(m.pagosUnitur) : "–"}</td><td class="r strong ${m.saldo < 0 ? "out" : ""}">${sfmt(m.saldo)}</td>
    <td class="r">${m.enCurso ? `<span class="badge muted2">En curso al ${m.hasta.slice(0, 5)}</span>` : m.pendiente > 0 ? `<span class="badge urg">Pendiente ${fmt(m.pendiente)}</span>` : m.saldo < 0 ? `<span class="badge muted2">Compensado</span>` : `<span class="badge dep">Pagado</span>`}</td>
    ${celdaImp(m)}</tr>`).join("");
  const t = k => sumBy(ms.filter(m => !m.enCurso), m => m[k]);
  const pagos = TOT.pagos.map(p => `<tr><td>${p.fecha}</td><td>${esc(p.medio)}</td><td class="r strong in">${fmt(p.monto)}</td></tr>`).join("");
  return `<div class="det">${totComo()}</div>` + `<section><h2>Conciliación mes a mes</h2><div class="h2sub">Saldo de cada mes a favor de UNITUR. Botellas: «↪» = crédito sobrante que pasó al mes siguiente. Pagos imputados = pagos de Totals aplicados a cada mes por orden de fecha, del mes más viejo al más nuevo (un mes con saldo negativo compensa el siguiente). Tocá un mes para ver el detalle.</div>
    <div class="card"><table class="sum totc"><thead><tr><th>Mes</th><th class="r">USD 24.500 en $</th><th class="r">Retiros socios</th><th class="r">Botellas</th><th class="r hide-sm">Pagos UNITUR</th><th class="r">Saldo del mes</th><th class="r">Estado</th><th class="r">Pagos imputados</th></tr></thead>
    <tbody>${rows}<tr class="tot"><td>TOTAL${ms.some(m => m.enCurso) ? " meses cerrados" : ""}</td><td class="r">${fmt(t("usdPesos"))}</td><td class="r">− ${fmt(t("retiros"))}</td><td class="r"></td><td class="r hide-sm">${fmt(t("pagosUnitur"))}</td><td class="r">${fmt(t("saldo"))}</td><td class="r">Pend. ${fmt(t("pendiente"))}</td><td class="r">${fmt(sumBy(ms, pagImp))}</td></tr></tbody></table></div></section>
    <section class="det"><h2>Pagos recibidos de Totals</h2><div class="h2sub">Se ven también como ingresos en Cajas (Efectivo, BBVA y Mercado Pago).</div>
    <div class="card"><table class="sum"><thead><tr><th>Fecha</th><th>Medio</th><th class="r">Importe</th></tr></thead><tbody>${pagos}
    <tr class="tot"><td colspan="2">TOTAL PAGADO</td><td class="r">${fmt(sumBy(TOT.pagos, p => p.monto))}</td></tr></tbody></table></div></section>`;
}
// Mes en curso: unidades disponibles del crédito, descontando las planillas de carga pendientes de despacho (sin marcar como facturadas).
function botDisp(m, line) {
  const PB = 2250, n = v => Math.round(v).toLocaleString("es-AR");
  const disp = Math.round((m.aEntregar || 0) - (m.retiradas || 0)), pd = TOT.pendDespacho;
  let h = `<div class="dispbox"><div class="wtitle sm">Unidades disponibles</div>` +
    line("Crédito disponible del mes", `${n(m.aEntregar)} u.<div class="code">${fmt(m.credito)}</div>`, "", (m.aEntregar || 0) > 30000 ? "30.000 del mes + lo que sobró del mes anterior" : "") +
    line("Retiradas en el mes", `− ${n(m.retiradas)} u.<div class="code">${fmt(m.credito - m.botSaldo)} a lista Totals</div>`, "neg", `hasta el ${m.hasta}`) +
    line("Subtotal: unidades disponibles", `${n(disp)} u.<div class="code">${m.botSaldo < 0 ? "− " : ""}${fmt(Math.abs(m.botSaldo))}</div>`, "sub", `crédito − retiradas · en $: crédito disponible a lista Totals`);
  if (pd) {
    const conLista = !!pd.listaNombre, val = pd.importe != null ? pd.importe : pd.unid * PB, fin = (m.botSaldo || 0) - val, finU = disp - pd.unid;
    const url = pd.url || "https://gzanatta02.github.io/#/carga/pendientes";
    h += line(`Pendientes de despacho <a class="vlink" href="${esc(url)}" target="${url.charAt(0) === "#" ? "_self" : "_blank"}">ver planillas →</a>`, `− ${fmt(val)}<div class="code">${n(pd.unid)} u.</div>`, "neg",
      `${pd.n} planilla${pd.n === 1 ? "" : "s"} de carga sin marcar como facturada · ${conLista ? "a la lista de Totals (precio de venta)" : "a $ " + PB.toLocaleString("es-AR") + " (provisorio)"}${pd.al ? " · al " + esc(pd.al) : ""}`) +
      line(fin >= 0 ? "Crédito disponible después de las pendientes" : "Nos pasamos del crédito", `${fin < 0 ? "− " : ""}${fmt(Math.abs(fin))}<div class="code">en unidades: ${finU < 0 ? "− " : ""}${n(Math.abs(finU))} u.</div>`, fin >= 0 ? "pos sub" : "neg sub",
        `crédito disponible en $ − pendientes a lista Totals`);
  }
  return h + `</div>`;
}
function totMes(m) {
  const socios = Object.entries(m.socios).sort((a, b) => b[1] - a[1]);
  const otros = m.otros || [];
  const line = (label, val, cls, note) => `<div class="wline ${cls || ""}"><div><div class="wl">${label}</div>${note ? `<div class="code">${note}</div>` : ""}</div><div class="wv">${val}</div></div>`;
  const bot = m.botSaldo < 0
    ? line("Excedente: UNITUR debe a Totals", "− " + fmt(-m.botSaldo), "neg", `Retiró ${m.retiradas.toLocaleString("es-AR")} botellas sobre un crédito de ${Math.round(m.aEntregar).toLocaleString("es-AR")}; lo que excede se paga a costo industrial`)
    : m.enCurso ? line("Crédito sin usar hasta ahora", fmt(m.botSaldo) + `<div class="code">${botU(m)} botellas</div>`, "", `Retiró ${m.retiradas.toLocaleString("es-AR")} botellas de ${Math.round(m.aEntregar).toLocaleString("es-AR")} (${fmt(m.credito - m.botSaldo)} a precio de lista Totals)`)
    : line("Sin excedente", m.botSaldo > 0 ? fmt(m.botSaldo) + ` ↪ al mes siguiente (${botU(m)} botellas)` : "–", "muted", `Retiró ${m.retiradas.toLocaleString("es-AR")} botellas sobre un crédito de ${Math.round(m.aEntregar).toLocaleString("es-AR")}`);
  return `<section><h2>${esc(m.label)} ${m.anio || ""}${m.enCurso ? " · en curso" : ""}</h2><div class="h2sub">${m.enCurso ? `Retiros y botellas al ${m.hasta}. Tipo de cambio $ ${m.tc.toLocaleString("es-AR")}${m.tcInfo ? ` (el más alto entre Banco Nación y DolarHoy del ${m.tcInfo.fecha.slice(0, 5)})` : ""}. El mes se cierra a fin de mes: los números van a cambiar.` : `Tipo de cambio de cierre: $ ${m.tc.toLocaleString("es-AR")}`}</div>
    <div class="mesgrid">
      <div class="card wcard"><div class="wtitle"><span class="stn">1</span>Dólares</div>
        ${line("USD 24.500 × $ " + m.tc.toLocaleString("es-AR"), fmt(m.usdPesos))}
        ${line("Retiros de socios y gastos", "− " + fmt(m.retiros), "neg", "USD " + Math.round(m.retiros / m.tc).toLocaleString("es-AR"))}
        ${line("Quedan a favor de UNITUR", fmt(m.usdPesos - m.retiros), "sub")}</div>
      <div class="card wcard botcard"><div class="wtitle"><span class="stn">2</span>Botellas</div>
        <div class="bot3">
          <div class="b3"><div class="b3l">Crédito del mes</div><div class="b3v">${fmt(m.credito)}</div><div class="b3u">${Math.round(m.aEntregar).toLocaleString("es-AR")} botellas</div></div>
          <div class="b3"><div class="b3l">Botellas retiradas</div><div class="b3v">${fmt(m.credito - m.botSaldo)}</div><div class="b3u">${Math.round(m.retiradas).toLocaleString("es-AR")} botellas${m.enCurso ? " · a lista Totals" : ""}</div></div>
          ${m.enCurso && botPorU(m) ? `<div class="b3 rest"><div class="b3l">Botellas disponibles</div><div class="b3v">${botU(m)} u.</div><div class="b3u">crédito − retiradas · <span class="gris">≈ ${fmt((m.aEntregar - m.retiradas) * 2250)} a $ 2.250</span></div></div>` : `<div class="b3 ${m.botSaldo < 0 ? "neg" : "rest"}"><div class="b3l">${m.botSaldo < 0 ? "Excedente (se paga)" : "Saldo restante"}</div><div class="b3v">${m.botSaldo < 0 ? "− " + fmt(-m.botSaldo) : fmt(m.botSaldo)}</div><div class="b3u">${botU(m)} botellas${m.botSaldo < 0 ? " de más" : ""}${botL(m)}</div></div>`}
        </div>
        ${m.enCurso && m.botSaldo >= 0 ? "" : bot}${m.enCurso ? botDisp(m, line) : ""}</div>
      <div class="card wcard"><div class="wtitle"><span class="stn">3</span>Pagos de UNITUR a Totals</div>
        ${m.pagosUnitur ? line("Entregado por UNITUR", "+ " + fmt(m.pagosUnitur), "pos", m.pagosNota || "") : line("Sin pagos este mes", "–", "muted")}</div>
      ${m.enCurso ? `<div class="card wcard result pend"><div class="wtitle">Resultado parcial al ${m.hasta.slice(0, 5)}</div>
        <div class="res2"><div><div class="rl">Saldo en dólares</div><div class="bigv">${fmt(m.saldo)}</div><div class="h2sub">a favor de UNITUR</div></div>
        ${botPorU(m) ? `<div><div class="rl">Botellas disponibles</div><div class="bigv">${botU(m)} u.</div><div class="h2sub">crédito − retiradas · <span class="gris">≈ ${fmt((m.aEntregar - m.retiradas) * 2250)} a $ 2.250</span></div></div></div>` : `<div><div class="rl">Saldo en botellas pendientes</div><div class="bigv">${fmt(m.botSaldo)}</div><div class="h2sub">equivale a <b>${botU(m)} botellas</b>${botL(m)}</div></div></div>`}
        <div class="restot">${botPorU(m) ? `Saldo en dólares + botellas disponibles a $ 2.250: <b>${fmt(m.saldo + (m.aEntregar - m.retiradas) * 2250)}</b>` : `Total pendiente según la planilla: <b>${fmt(m.saldo + m.botSaldo)}</b>`}</div>
        <span class="badge muted2">En curso</span></div>` : `<div class="card wcard result ${m.pendiente > 0 ? "pend" : "ok"}"><div class="wtitle">Resultado del mes</div>
        <div class="bigv">${fmt(Math.abs(m.saldo))}</div><div class="h2sub">${m.saldo >= 0 ? "a favor de UNITUR" : "a favor de Totals (se compensó con el mes siguiente)"}</div>
        ${m.pendiente > 0 ? `<span class="badge urg">Pendiente de pago: ${fmt(m.pendiente)}</span>` : m.saldo < 0 ? `<span class="badge muted2">Compensado</span>` : `<span class="badge dep">Pagado</span>`}</div>`}
    </div></section>
    <div class="note det">El detalle de las ${Math.round(m.retiradas).toLocaleString("es-AR")} botellas y de los retiros de socios de ${esc(m.label)} está más abajo, en «Detalle del acuerdo».</div>`;
}

const dst = { mes: TOT.meses[TOT.meses.length - 1].id, tab: "bot" };
const cleanArt = d => d.replace(/\s+/g, " ").replace(/\b(\d+)\s*[xX]\s*/, "").trim();
function renderTotDet() {
  const ms = TOT.meses, m = ms.find(x => x.id === dst.mes);
  const chips = ms.map(x => `<button class="chip ${dst.mes === x.id ? "on" : ""}" data-m="${x.id}">${esc(x.label)}</button>`).join("");
  const tabs = [["bot", "Botellas retiradas"], ["ret", "Retiros de socios"]].map(([k, l]) => `<button class="seg ${dst.tab === k ? "on" : ""}" data-t="${k}">${l}</button>`).join("");
  let body = "";
  if (dst.tab === "bot") {
    const rows = TDET.bot[m.id] || [];
    const blk = (seg, title, sub) => {
      const rs = rows.filter(r => r[4] === seg); if (!rs.length) return "";
      const u = sumBy(rs, r => r[1]), t = sumBy(rs, r => r[3]);
      return `<div class="card dcard ${seg}"><div class="dhead"><div><b>${title}</b><div class="h2sub">${sub}</div></div><div class="r"><div class="strong">${Math.round(u).toLocaleString("es-AR")} botellas</div><div class="${seg === "excedente" ? "out" : "muted"}">${fmt(t)}</div></div></div>
        <table class="arttab"><thead><tr><th>Artículo</th><th class="r">Botellas</th><th class="r hide-xs">Precio unit.</th><th class="r">Importe</th></tr></thead><tbody>
        ${rs.slice().sort((a, b) => b[1] - a[1]).map(r => `<tr><td>${esc(cleanArt(r[0]))}</td><td class="r strong">${Math.round(r[1]).toLocaleString("es-AR")}</td><td class="r hide-xs muted">${fmt(r[2])}</td><td class="r">${fmt(r[3])}</td></tr>`).join("")}
        </tbody></table></div>`;
    };
    const tu = sumBy(rows, r => r[1]);
    body = `<div class="h2sub">${Math.round(tu).toLocaleString("es-AR")} botellas retiradas en ${esc(m.label)}. Primero consumen el crédito a precio de lista Totals; lo que excede se paga a costo industrial.</div>
      ${blk("credito", "Dentro del crédito", "Valuadas a precio de lista Totals")}
      ${blk("excedente", "Excedente", "Valuadas a costo industrial: UNITUR las paga")}
      ${rows.some(r => r[4] === "excedente") ? "" : m.enCurso ? `<div class="note">Mes en curso: hasta el ${m.hasta.slice(0, 5)} se usaron ${fmt(m.credito - m.botSaldo)} del crédito y quedan ${fmt(m.botSaldo)}.</div>` : `<div class="note">Este mes no hubo excedente${m.botSaldo > 0 ? `: sobró crédito por ${fmt(m.botSaldo)} y pasó al mes siguiente` : ""}.</div>`}`;
  } else {
    const mv = TDET.ret[m.id] || [];
    const socios = Object.entries(m.socios).sort((a, b) => b[1] - a[1]);
    const otros = m.otros || [];
    const key = n => n.toUpperCase().replace(/\s+S\s*A$/, "").trim();
    body = `<div class="h2sub">Retiros y gastos descontados de los USD 24.500 de ${esc(m.label)}: ${fmt(m.retiros)} (≈ USD ${Math.round(m.retiros / m.tc).toLocaleString("es-AR")}). Tocá un nombre para ver sus movimientos.</div>
      <div class="card">${socios.map(([n, v]) => {
        const items = mv.filter(x => key(x[0]) === key(n));
        return `<details class="soc"><summary><span class="sname">${esc(n)}</span><span class="sval">${fmt(v)}</span></summary>
          ${items.length ? `<table class="sum"><tbody>${items.map(x => `<tr><td>${x[1]}</td><td class="hide-xs muted">${esc(x[2])} ${esc(x[3])}</td><td>${esc(x[5] || "")}</td><td class="r strong">${fmt(x[4])}</td></tr>`).join("")}</tbody></table>`
            : `<div class="note pad">La conciliación tiene solo el total de ${esc(n)}, sin el detalle de cada movimiento${/oropel/i.test(n) ? " (sueldos y cargas calculados)" : ""}.</div>`}</details>`;
      }).join("")}
      ${otros.map(o => `<div class="socx"><span class="sname">${esc(o[0])}</span><span class="sval">${fmt(o[1])}</span></div>`).join("")}
      <div class="socx tot"><span class="sname">TOTAL</span><span class="sval">${fmt(m.retiros)}</span></div></div>`;
  }
  $("tdet").innerHTML = `<section class="det tdsec"><h2>Detalle del acuerdo</h2>
    <div class="tools"><div class="segs">${tabs}</div><div class="chips"><span class="lbl">Mes:</span><span class="chips">${chips}</span></div></div>${body}</section>`;
  $("tdet").querySelectorAll(".chip").forEach(b => b.onclick = () => { dst.mes = b.dataset.m; renderTotDet(); });
  $("tdet").querySelectorAll(".seg").forEach(b => b.onclick = () => { dst.tab = b.dataset.t; renderTotDet(); });
}

const BOT_PROM = 2250;
function xlsTotals() {
  const ms = TOT.meses;
  const rows = ms.map(m => ({ k: m.pendiente > 0 ? "old" : "", c: [m.label + " " + (m.anio || ""), m.tc, m.usdPesos, -m.retiros, m.botSaldo < 0 ? m.botSaldo : 0, m.botSaldo > 0 ? m.botSaldo : 0, m.botSaldo > 0 ? Math.round(m.botSaldo / BOT_PROM) : null, m.pagosUnitur, m.saldo, m.pendiente, m.enCurso ? null : pagImp(m),
    m.enCurso ? "En curso al " + m.hasta : m.pendiente > 0 ? "Pendiente" : m.saldo < 0 ? "Compensado" : "Pagado"] }));
  rows.push({ k: "tot", c: ["TOTAL", null, undefined, undefined, undefined, null, null, undefined, undefined, undefined, undefined, ""] });
  const pagos = TOT.pagos.map(p => { const [d, mo, y] = p.fecha.split("/").map(Number); return { c: [new Date(Date.UTC(y, mo - 1, d)), p.medio, p.monto] }; });
  pagos.push({ k: "tot", c: [null, "TOTAL PAGADO"] });
  const brows = [], rrows = [], irows = [], imp = imputacion();
  ms.filter(m => imp[m.id] && (imp[m.id].det.length || imp[m.id].comp.length)).forEach(m => { const x = imp[m.id];
    irows.push({ k: "group", c: [`${m.label} ${m.anio || ""} — saldo ${fmt(m.saldo)}`] });
    x.det.forEach(d => { const [dd, mo, y] = d.fecha.split("/").map(Number); irows.push({ c: [m.label, new Date(Date.UTC(y, mo - 1, dd)), d.medio, d.monto] }); });
    x.comp.forEach(c => irows.push({ c: [m.label, null, "Compensado con " + c.de + " (no es un pago)", null] }));
    irows.push({ k: "sub", c: ["Subtotal " + m.label, null, ""] }); });
  irows.push({ k: "tot", c: ["TOTAL IMPUTADO", null, ""] });
  for (const m of ms) {
    const b = TDET.bot[m.id] || [], rr = TDET.ret[m.id] || [];
    if (b.length) { brows.push({ k: "group", c: [`${m.label} ${m.anio || ""} — ${Math.round(m.retiradas).toLocaleString("es-AR")} botellas`] });
      b.forEach(x => brows.push({ k: x[4] === "excedente" ? "old" : "", c: [cleanArt(x[0]), x[4] === "excedente" ? "Excedente (costo industrial)" : "Dentro del crédito", x[1], x[2], x[3]] }));
      brows.push({ k: "sub", c: ["Subtotal " + m.label, ""] }); }
    rrows.push({ k: "group", c: [`${m.label} ${m.anio || ""} — retiros ${fmt(m.retiros)}`] });
    const soc = Object.entries(m.socios).sort((a, b) => b[1] - a[1]);
    for (const [n, v] of soc) { const it = rr.filter(x => x[0].toUpperCase().replace(/\s+S\s*A$/, "") === n.toUpperCase().replace(/\s+S\s*A$/, ""));
      if (it.length) it.forEach(x => rrows.push({ c: [n, x[1], [x[2], x[3]].filter(Boolean).join(" "), x[5] || "", x[4]] }));
      else rrows.push({ c: [n, "", "", "Solo total (sin detalle de movimientos)", v] }); }
    (m.otros || []).forEach(o => rrows.push({ c: [o[0], "", "", "Otro descuento", o[1]] }));
    rrows.push({ k: "sub", c: ["Subtotal " + m.label] });
  }
  const pend = sumBy(ms, m => m.pendiente), cur = ms.find(m => m.enCurso);
  const kpis = [["Totals le debe a UNITUR (meses cerrados)", pend], ["Pagado por Totals", sumBy(TOT.pagos, p => p.monto)]];
  if (cur) { kpis.push([`${cur.label} en curso: saldo en dólares`, cur.saldo]); kpis.push([`${cur.label} en curso: crédito en botellas sin retirar`, cur.botSaldo]); kpis.push([`   equivale a botellas (÷ $ ${BOT_PROM.toLocaleString("es-AR")})`, Math.round(cur.botSaldo / BOT_PROM), "int"]); }
  return [
    { name: "Conciliación", title: "Acuerdo Totals — conciliación mes a mes", sub: "Saldo de cada mes a favor de UNITUR", kpis,
      columns: [{ h: "Mes", w: 18 }, { h: "TC", w: 9, t: "dec", sum: false }, { h: "USD 24.500 en $", w: 18, t: "money" }, { h: "Retiros socios", w: 18, t: "money" }, { h: "Excedente botellas", w: 18, t: "money" }, { h: "Crédito botellas sin usar", w: 20, t: "money", sum: false }, { h: "≈ Botellas sin usar", w: 14, t: "int", sum: false },
        { h: "Pagos UNITUR", w: 17, t: "money" }, { h: "Saldo del mes", w: 18, t: "money" }, { h: "Pendiente", w: 18, t: "money" }, { h: "Pagos imputados", w: 18, t: "money" }, { h: "Estado", w: 20 }], rows,
      note: `Botellas que quedan = botellas del crédito − botellas retiradas (desde noviembre 2026; en los meses anteriores, crédito sin usar ÷ $ 2.250). El total suma también el mes en curso. ` + NOTE_MANUAL },
    { name: "Pagos de Totals", title: "Pagos recibidos de Totals", columns: [{ h: "Fecha", w: 12, t: "date" }, { h: "Medio", w: 32 }, { h: "Importe", w: 18, t: "money" }], rows: pagos, note: NOTE_MANUAL },
    { name: "Imputación de pagos", title: "Pagos de Totals imputados a cada mes", sub: "Por orden de fecha, del mes más viejo al más nuevo. Un mes con saldo negativo compensa el siguiente.", columns: [{ h: "Mes", w: 18 }, { h: "Fecha del pago", w: 14, t: "date" }, { h: "Medio", w: 32 }, { h: "Importe imputado", w: 18, t: "money" }], rows: irows },
    { name: "Botellas", title: "Botellas retiradas por mes", sub: "Primero consumen el crédito a precio de lista Totals; lo que excede se paga a costo industrial (en naranja)",
      columns: [{ h: "Artículo", w: 40 }, { h: "Tipo", w: 26 }, { h: "Botellas", w: 12, t: "int" }, { h: "Precio unitario", w: 16, t: "money", sum: false }, { h: "Importe", w: 18, t: "money" }], rows: brows },
    { name: "Retiros de socios", title: "Retiros de socios y gastos por mes", columns: [{ h: "Socio", w: 24 }, { h: "Fecha", w: 12 }, { h: "Comprobante", w: 20 }, { h: "Detalle", w: 36 }, { h: "Importe", w: 18, t: "money" }], rows: rrows },
  ];
}
    return { raiz: r => { ROOT = r; }, renderTotals, xls: { totals: () => [xlsTotals(), "Acuerdo Totals"] } };
  }

  App.VENTAS = { HTML: HTML, CSS: CSS, motorVentas: motorVentas, motorTotals: motorTotals,
    excel: async function (gen, btn) {
      const old = btn ? btn.innerHTML : ""; if (btn) { btn.disabled = true; btn.textContent = "Generando…"; }
      try {
        await loadExcel();
        const [sheets, base] = gen();
        const wb = xWorkbook(sheets);
        const blob = new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
        const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${base} ${fileDate()}.xlsx`;
        document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
        toast("Excel descargado.");
      } catch (e) { console.error(e); toast("No se pudo generar el Excel. Revisá la conexión e intentá de nuevo.", true); }
      finally { if (btn) { btn.disabled = false; btn.innerHTML = old; } }
    } };
})();
