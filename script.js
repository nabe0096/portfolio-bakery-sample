/* =========================================================
   パン屋 ヒネモス ── 時刻と季節で表情が変わる仕掛け
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {

  /* ---------- ローディング幕 ---------- */
  const curtain = document.getElementById("curtain");
  setTimeout(() => curtain.classList.add("is-open"), 1100);

  /* ---------- 写真プレースホルダー ----------
     images/ に指定のファイル名で写真を入れると自動で表示される。
     写真がまだ無い間は「ここに◯◯の写真」という額縁を表示する。
     枠内の全部の写真が無いときだけ額縁になる（ヒーローは複数枚対応）。 */
  document.querySelectorAll(".photo").forEach((frame) => {
    const imgs = [...frame.querySelectorAll("img")];
    let failed = 0;
    imgs.forEach((img) => {
      const markBroken = () => {
        img.classList.add("is-broken");
        // 表示中のスライドが欠けていたら、生きている写真に交代
        if (img.classList.contains("is-active")) {
          img.classList.remove("is-active");
          const alive = imgs.find((i) => !i.classList.contains("is-broken"));
          if (alive) alive.classList.add("is-active");
        }
        failed += 1;
        if (failed === imgs.length) frame.classList.add("is-empty");
      };
      if (img.complete && img.naturalWidth === 0) markBroken();
      else img.addEventListener("error", markBroken);
    });
  });

  /* ---------- ヒーロー：写真を順番にクロスフェード ---------- */
  const heroSlides = [...document.querySelectorAll(".hero__bg img")];
  setInterval(() => {
    const alive = heroSlides.filter((img) => !img.classList.contains("is-broken"));
    if (alive.length < 2) return;
    const currentIdx = alive.findIndex((img) => img.classList.contains("is-active"));
    const next = alive[(currentIdx + 1) % alive.length];
    alive.forEach((img) => img.classList.remove("is-active"));
    next.classList.add("is-active");
  }, 6000);

  /* ---------- 帯：画面幅に合わせて文字を複製し、途切れなく流す ---------- */
  const marqueeTrack = document.getElementById("marquee-track");
  const marqueeStage = marqueeTrack.parentElement;
  let marqueeBuiltFor = 0;
  const buildMarquee = () => {
    const probe = marqueeTrack.querySelector(".marquee__item");
    const itemWidth = probe ? probe.getBoundingClientRect().width : 0;
    if (!itemWidth) return;
    // 幅が取れない場面でも足りるよう、最後は画面の実寸を頼りにする
    const stageWidth =
      marqueeStage.getBoundingClientRect().width || window.innerWidth || screen.width;
    if (stageWidth === marqueeBuiltFor) return;
    marqueeBuiltFor = stageWidth;

    // 1グループが必ず画面幅を超えるまで複製する（右側に空白を作らないため）
    const perGroup = Math.max(2, Math.ceil(stageWidth / itemWidth) + 1);
    const group = document.createElement("div");
    group.className = "marquee__group";
    for (let i = 0; i < perGroup; i += 1) group.appendChild(probe.cloneNode(true));
    marqueeTrack.replaceChildren(group, group.cloneNode(true));

    // 画面幅が変わっても流れる速さは一定に保つ（毎秒42px＝読みやすい速さ）
    marqueeTrack.style.setProperty(
      "--marquee-duration",
      `${Math.round((perGroup * itemWidth) / 42)}s`
    );
  };
  buildMarquee();
  // 明朝体の読み込みで文字幅が変わるため、読み込み後に測り直す
  if (document.fonts) document.fonts.ready.then(buildMarquee);
  // 画面幅の確定・リサイズ・端末の回転に追従する
  if (window.ResizeObserver) new ResizeObserver(buildMarquee).observe(marqueeStage);

  /* ---------- ヘッダー：スクロールで透明→紙色 ---------- */
  const header = document.getElementById("header");
  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 40);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- 今日の日付・営業ステータス ---------- */
  const now = new Date();
  const youbi = ["日", "月", "火", "水", "木", "金", "土"];
  const dateEl = document.getElementById("hero-date");
  dateEl.textContent = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日（${youbi[now.getDay()]}）`;

  // 営業時間 7:00–17:00 / 定休日：水曜・第2木曜
  const statusEl = document.getElementById("shop-status");
  const statusText = statusEl.querySelector(".header__status-text");
  const isSecondThursday = now.getDay() === 4 && Math.ceil(now.getDate() / 7) === 2;
  const isHoliday = now.getDay() === 3 || isSecondThursday;
  const hourNow = now.getHours() + now.getMinutes() / 60;

  const greetingEl = document.getElementById("hero-greeting");
  if (isHoliday) {
    statusEl.classList.add("is-closed");
    statusText.textContent = "本日定休日";
    greetingEl.textContent = "きょうはお休み、窯の掃除の日";
  } else if (hourNow >= 7 && hourNow < 17) {
    statusEl.classList.add("is-open");
    statusText.textContent = "本日営業中 7:00–17:00";
    greetingEl.textContent = "きょうも焼いています";
  } else {
    statusEl.classList.add("is-closed");
    statusText.textContent = hourNow < 7 ? "仕込み中（7:00開店）" : "本日は閉店しました";
    greetingEl.textContent = hourNow < 7 ? "いま、仕込みの真っ最中" : "また明日、窯に火が入ります";
  }

  /* ---------- 焼き上がり時刻表：いまの窯をハイライト ---------- */
  const clockEl = document.getElementById("now-clock");
  const nowMsgEl = document.getElementById("now-message");
  const items = [...document.querySelectorAll(".timetable__item")];

  const updateTimetable = () => {
    const t = new Date();
    clockEl.textContent =
      `${t.getHours()}:${String(t.getMinutes()).padStart(2, "0")}`;

    const minutesNow = t.getHours() * 60 + t.getMinutes();
    let currentIndex = -1;

    items.forEach((item, i) => {
      const [h, m] = item.dataset.time.split(":").map(Number);
      const bakeMinutes = h * 60 + m;
      item.classList.remove("is-past", "is-now");
      if (minutesNow >= bakeMinutes) currentIndex = i;
    });

    if (isHoliday) {
      nowMsgEl.textContent = "本日は定休日です";
    } else if (currentIndex === -1) {
      nowMsgEl.textContent = "最初の窯出しは 7:00 です";
    } else if (minutesNow >= 17 * 60) {
      // 閉店後：全部「過去の窯」にして、焼きたてバッジは出さない
      items.forEach((item) => item.classList.add("is-past"));
      nowMsgEl.textContent = "本日の窯出しは終了しました";
    } else {
      items.forEach((item, i) => {
        if (i < currentIndex) item.classList.add("is-past");
        if (i === currentIndex) item.classList.add("is-now");
      });
      nowMsgEl.textContent =
        currentIndex === items.length - 1
          ? "本日の窯出しは終了しました"
          : `次の窯出しは ${items[currentIndex + 1].dataset.time} です`;
    }
  };
  updateTimetable();
  setInterval(updateTimetable, 30 * 1000);

  /* ---------- 旬のパン：いまの季節を自動ハイライト ---------- */
  const month = now.getMonth() + 1;
  const season =
    month >= 3 && month <= 5 ? "spring" :
    month >= 6 && month <= 8 ? "summer" :
    month >= 9 && month <= 11 ? "autumn" : "winter";
  const seasonCard = document.querySelector(`.shun__card[data-season="${season}"]`);
  if (seasonCard) seasonCard.classList.add("is-in-season");

  /* ---------- 図鑑：自動で流れる棚＋矢印ボタン ---------- */
  const scroller = document.getElementById("zukan-scroller");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // カードを一巡ぶん複製して、切れ目のないループにする
  const originals = [...scroller.children];
  originals.forEach((card) => {
    const clone = card.cloneNode(true);
    clone.setAttribute("aria-hidden", "true");
    scroller.appendChild(clone);
  });
  const halfWidth = () => scroller.scrollWidth / 2;

  let autoPaused = false;
  let resumeTimer;
  const pauseAuto = (ms) => {
    autoPaused = true;
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => { autoPaused = false; }, ms);
  };

  // ゆっくり自動で横に流れる（触っている間は止まる）
  if (!reduceMotion) {
    const drift = () => {
      if (!autoPaused && !document.hidden) {
        scroller.scrollLeft += 0.6;
        if (scroller.scrollLeft >= halfWidth()) scroller.scrollLeft -= halfWidth();
      }
      requestAnimationFrame(drift);
    };
    requestAnimationFrame(drift);
  }
  scroller.addEventListener("pointerenter", () => { autoPaused = true; clearTimeout(resumeTimer); });
  scroller.addEventListener("pointerleave", () => { autoPaused = false; });
  scroller.addEventListener("touchstart", () => pauseAuto(4000), { passive: true });
  scroller.addEventListener("touchmove", () => pauseAuto(4000), { passive: true });

  // 左右ボタン：カード1枚ぶんずつ移動
  const cardStep = () => {
    const card = scroller.querySelector(".zukan__card");
    const gap = parseFloat(getComputedStyle(scroller).gap) || 20;
    return card.getBoundingClientRect().width + gap;
  };
  const moveBy = (dir) => {
    pauseAuto(4000);
    // ループの継ぎ目をまたがないよう、端に近いときは反対側へワープしてから動かす
    if (dir < 0 && scroller.scrollLeft < cardStep()) scroller.scrollLeft += halfWidth();
    if (dir > 0 && scroller.scrollLeft > halfWidth()) scroller.scrollLeft -= halfWidth();
    scroller.scrollBy({ left: dir * cardStep(), behavior: "smooth" });
  };
  document.getElementById("zukan-prev").addEventListener("click", () => moveBy(-1));
  document.getElementById("zukan-next").addEventListener("click", () => moveBy(1));

  /* ---------- スクロールで浮かび上がる ---------- */
  const revealTargets = document.querySelectorAll(
    ".section__head, .news__item, .timetable__item, .shun__card, .about__grid > *, .insta__item, .insta__foot, .info__grid > *, .info__map"
  );
  revealTargets.forEach((el) => el.classList.add("reveal"));
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
  );
  revealTargets.forEach((el) => observer.observe(el));

  /* ---------- スマホメニュー ---------- */
  const burger = document.getElementById("burger");
  const nav = document.getElementById("nav");
  burger.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    burger.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", open);
    burger.setAttribute("aria-label", open ? "メニューを閉じる" : "メニューを開く");
    document.body.style.overflow = open ? "hidden" : "";
  });
  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("is-open");
      burger.classList.remove("is-open");
      burger.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
    });
  });

});
