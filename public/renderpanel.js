function renderPanel(p) {
  const k = p.kind, st = p.st;
  switch (k) {
    case 'news': return newsHtml(p);
    case 'xmasshow': return xmasHtml();
    case 'casino': case 'slot': case 'hilo': case 'roul': case 'bj': return czHtml(k, st);
    case 'arcade': return svPanel(p);
    case 'arcm': case 'claw': return arcHtml(k, st);
    case 'bar': case 'bstage': return barHtml(k, st);
    case 'craft': return craftHtml(st);
    case 'astats': return me.admin ? aStatsHtml(p) : '';
    case 'noti': return lbNotiHtml();
    case 'ev7': return ev7Html();
    case 'lkev': return lkEvHtml();
    case 'fairgame': return panFairgame(st);
    case 'lk': return panLk(k, st);
    case 'lksky': return panLksky(st);
    case 'fbpost': return panFbpost(p, k);
    case 'hospital': return hospitalHtml(p);   // 🏥 hospitalview.js
    case 'icu': return icuHtml(p);   // 🚨 icuview.js
    case 'office': return officeHtml(p);   // 💼 officeview.js
    case 'ranch': return panRanch();
    case 'gymdesk': return gymHtml();   // 🏋️ gymgame.js
    case 'sdesk': return klHtml(p);   // 🎓 classroom.js
    case 'chair':
      return `<h2>💺 โต๊ะทำงาน</h2><div class="sub">สำหรับพนักงานบริษัท ตอนนี้งานบริษัทคือส่งเอกสาร 📄 รับงานที่ฝ่ายบุคคล (เคาน์เตอร์หน้าออฟฟิศ)</div>${needCareer('office')}`;
    case 'market': return marketPanel(p);   // 🏪 market.js
    case 'fortune': return panFortune(k, st);
    case 'ghostw': return panGhostw(p);
    case 'shamanjoin': return panShamanjoin();
    case 'wpray': return panWpray(st);
    case 'warehouse': return panWarehouse(k, st);
    case 'rider': return panRider();
    case 'kitchen': return kitchenHtml(p, st);   // 🍳 cookview.js
    case 'bed': return panBed(k, st);
    case 'haunt': return hgHtml(st);
    case 'hstair': return panHstair(p, st);
    case 'yzone': {
      const s = STN(st), mine = me.house === s.idx;
      if (!mine) return '<h2>🔒 พื้นที่สวน</h2><div class="sub">เฉพาะเจ้าของบ้านเท่านั้นที่ขยายสวนได้</div>';
      return myHomeHtml({ z: s.z, ...p });   // 🏡 the same page as everywhere, with this part of the yard picked
    }
    case 'yfield': return panYfield(st);
    case 'hbox': return panHbox();
    case 'myhome': return myHomeHtml(p);
    case 'mhparty': return mhPartyHtml(p.d);
    case 'homedeco': return homeDecoHtml(p);   // 🛋️ decoview.js
    case 'condo': return panCondo(k, st);
    case 'celev': return panCelev(st);
    case 'cbed': return panCbed(st);
    case 'hbed': return panHbed(st);
    case 'shadow': return shadowPanel();
    case 'caseend': return caseEndHtml(p.d);
    case 'detcase': return detPanel();
    case 'utbook': case 'cem': return utPanel();
    case 'library': return libraryHtml(st);
    case 'school': return schoolHtml(p);   // 🎓 schoolview.js
    case 'furnshop': case 'plantshop': case 'petshop': case 'fashion': case 'barber': case 'dealer': case 'cstore': case 'pshop': case 'sweets': case 'tshop': case 'bakery': case 'restaurant': case 'toolshop': case 'balloon': return svPanel(p);   // 🛍️ shopview.js
    case 'pets': return petsPanel(p);
    case 'bag': return bagPanel(p);
    case 'career': return jobPanel(p);   // 💼 jobview.js
    case 'garage': return paintPanel(p);   // 🎨 garage.js (the cars themselves: a tab of the bag)
    case 'bank': return bankPanel(p, st);   // 🏦 moneyview.js
    case 'pier': return panPier(st);
    case 'merit': return `<h2>🙏 ปล่อยปลาทำบุญ</h2><div class="sub">ปล่อยปลาจากกระเป๋าคืนสระ ได้ "บุญหนุนนำ" โชคปลาหายาก x1.3 ขยะน้อยลง ทุกที่ที่ตกปลา · ปลายิ่งแพงยิ่งได้บุญนาน (2–60 นาที/ตัว สะสมสูงสุด 3 ชม.) · ไม่ต้องมีเบ็ด</div>${meritBox(STN(st), st, true)}`;
    case 'fishclub': return panFishclub(p, st);
    case 'staff': {
      const S = STN(st), key = S.career;
      if (key === 'fishing') return svPanel(p);   // 🎣 น้าเล็ก's rods
      return staffHtml(p);   // 🧑‍💼 staffview.js
    }
    case 'estate': return panEstate(p, k, st);
    case 'door': return houseDoor(STN(st), st);
    case 'fishcomp': return fishCompPanel();
    case 'capsule': return capsulePanel();   // 📮 capsuleview.js
    case 'lifework': return lwPanel(p);   // 🧰 lifework.js
    case 'plot': return plotPanel();   // 🃏 plotview.js
    case 'nyphoto': return nypPanel(p);   // 📸 nyphoto.js
    case 'pcard': return pcdPanel(p);   // 💌 inviteview.js
    case 'neigh': return neighPanel(p);   // 🍱 neighview.js
    case 'hens': return hensPanel();   // 🐔 henview.js
    case 'guests': return guestsPanel();   // 🌼 guestview.js
    case 'seaboat': return sbtPanel();   // 🐚 seaboat.js
    case 'seabond': return seabondPanel();   // 🐚 seabond.js
    case 'seahome': return seahomePanel();
    case 'hboat': return hboatPanel();   // ⛵ boatview.js
    case 'seacase': return seacasePanel();   // 🕯️ seacase.js
    case 'seaphoto': return seaphotoPanel();
    case 'seafix': return seafixPanel();   // 🔨 seafix.js
    case 'week': return weekPanel();   // 🎬 weekview.js
    case 'cal': return calHtml(p);
    case 'dg': return dgHtml(st);
    case 'wed': return wedHtml(st, false);
    case 'couple': return wedHtml(null, true);
    case 'wedask': return `<h2>💍 ขอแต่งงาน</h2><div class="wdA">${pplPic({ bg: 5, h: .8, d: .02, L: [...[pplIn(p.name)].filter(Boolean).map(f => ({ f, n: p.name, x: 34 })), { f: pplMe(), n: me.name, x: 66 }] })}<p><b data-raw>${esc(p.name)}</b> ขอคุณแต่งงาน${G.rings?.[p.ring] ? ` ด้วย${G.rings[p.ring].icon} ${esc(G.rings[p.ring].name || '')}` : ''}</p><small>ตกลงแล้วไปที่ซุ้มแต่งงานในวัดด้วยกันภายใน 15 นาที</small></div><div class="grid2">${B('💞 ตกลง', { fn: 'wedAns', yes: 1 }, 'primary')}${B('ยังก่อน', { fn: 'wedAns', yes: 0 })}</div>`;
    case 'auc': return aucWHtml();
    case 'homes': return homesPanel();
    case 'folks': return folksPanel(p);
    case 'proj': return projPanel(p);
    case 'projsign': return panProjsign(p);
    case 'storylog': return storyLogPanel(p);
    case 'ms': return msPanel(p);
    case 'persona': return pcFrom(p) + personaPanel();
    case 'n3': return n3Panel();
    case 'paper': return paperPanel();
    case 'nightmkt': return nmPanel();
    case 'bus99': return bus99Panel();
    case 'tour': return tourPanel();
    case 'shelf': return shelfPanel(p);
    case 'breed': return breedPanel(p);
    case 'fambaby': return fmBabyPanel(p);
    case 'spon': return sponPanel();
    case 'journal': return journalPanel(p);
    case 'folkgift': return folkGiftPanel(p);
    case 'fishrecs': return fishRecsPanel();
    case 'eggbook': return eggBookPanel();
    case 'lbook': return lbookPanel(p);
    case 'memlock': return memLockPanel();
    case 'jailwork': return me.jail ? `<h2>👕 งานในคุก</h2>${rwFacts([['พ้นโทษใน', jailLeft()], ['ความผิด', '⭐'.repeat(me.jail.s)]])}<div class="rwG two"><div class="rwC"><span>👕</span><b>พับผ้าลดโทษ</b><small>ครั้งละ 20 วิ ความดี +5</small>${B('พับผ้า', { t: 'act', st, a: 'fold' }, 'primary')}</div><div class="rwC"><span>💸</span><b>ประกันตัว</b><small>ออกได้ทันที</small>${B(money(me.jail.bail), { t: 'bail' })}</div></div>` : '<h2>👕 งานในคุก</h2><div class="sub">ไม่ได้ติดคุก</div>';
    case 'police': return policeHtml(st);   // 👮 policeview.js
    case 'square': return squarePanel();
    case 'ride': return panRide(st);
    case 'gate': return `<h2>${STN(st).icon} ${STN(st).label}</h2>${B('เดินทาง', { t: 'act', st, a: 'go' }, 'primary big')}`;
    case 'seat': return `<h2>🪑 ที่นั่ง</h2>${B('นั่งพัก', { t: 'act', st, a: 'sit' }, 'primary big')}`;
    case 'quests': return questsPanel(p);
    case 'dreams': return dreamsPanel(p.from);
    case 'achv': return achvPanel();
    case 'rewards': return rewardsPanel();
    case 'tguide': return tguidePanel();
    case 'obhelp': return obHelpPanel();
    case 'bboard': return bbPanel();
    case 'ach':
    case 'ledger': return ledgerHtml(p);
    case 'tpass': return passHtml();
    case 'gemx': return gemxHtml();
    case 'vip': return vipHtml();
    case 'gacha': return gachaPanel(p);   // 🎱
    case 'gems': return shopHtml();   // 💎 topup.js
    case 'topup': return topupHtml();
    case 'payadmin': return me.admin ? payAdminHtml(p) : '';
    case 'revans': return revAnsHtml(p);   // 📝 goddata.js
    case 'profile': return profPage(p);   // 🪪 profcard.js
    case 'mail': return mailPanel(p);
    case 'phone': return phonePanel(p);
    case 'rank': return rankPanel(p);   // 🏆 rankview.js
    case 'chat': return chatPanel();   // 💬 chatroom.js
    case 'screen': return panScreen();
    case 'keys': return panKeys(k);
    case 'help':
      return panHelp();
    case 'fbprof': return fbProfPage(p);
    case 'player': return playerPage(p);
    case 'gang': return gangPanel(p);
    case 'mayor': return mayorPanel();
    case 'ideas': return ideasPanel(p);
    case 'gidea': return gideaPanel(p);
    case 'grev': return grevPanel(p);
    case 'lotto': return lottoPanel();
    case 'invite': return invitePanel();
    case 'mentor': return mentorPanel(p);   // 🤝 mentorview.js
    case 'friends': return friendsPanel(p);   // 👥 friends.js
    case 'bug': return bugPanel();   // 🐞 setview.js
    case 'god': return godPanel();   // 👑 godview.js
    case 'mod': return panMod();
    case 'transit': return transitHtml(st);   // 🏍️🚌 transitview.js
    case 'stalls': return stallsPanel(p);   // 🏮 public/stallview.js
    case 'camera': return cameraHtml();   // 📸 public/jobgames.js
    case 'album': return albumHtml().replace('<div class="alT">', pcFrom(p) + '<div class="alT">');
    case 'shabu': return panShabu(k);
    case 'auras': return panAuras(p);
    case 'more': return panMore();
    case 'settings': return setPanel(p);   // ⚙️ setview.js
  }
  return '';
}
