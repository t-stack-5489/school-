(function () {
  "use strict";

  const DB_NAME = "school-compass";
  const DB_VERSION = 2;
  const STORE_NAME = "schools";
  const SETTINGS_STORE = "settings";
  const PREFERENCES_KEY = "preferences";
  const SAMPLE_INITIALIZED_KEY = "sampleDataInitialized";
  const BACKUP_FORMAT = "school-compass-backup";
  const BACKUP_VERSION = 1;
  const criteria = [
    { key: "environment", label: "学習環境" },
    { key: "club", label: "部活動" },
    { key: "pathway", label: "進路" },
    { key: "atmosphere", label: "学校の雰囲気" },
    { key: "facilities", label: "設備・施設" },
    { key: "commute", label: "通学利便性" },
    { key: "events", label: "学校行事" },
    { key: "satisfaction", label: "本人の満足度" },
    { key: "costFit", label: "費用負担との相性" }
  ];
  const preferenceDimensions = [
    { key: "learning", label: "学習環境", criteria: ["environment"] },
    { key: "club", label: "部活動", criteria: ["club"] },
    { key: "pathway", label: "進路", criteria: ["pathway"] },
    { key: "commute", label: "通学時間・利便性", criteria: ["commute"] },
    { key: "cost", label: "費用負担との相性", criteria: ["costFit"] },
    { key: "schoolLife", label: "学校生活", criteria: ["atmosphere", "facilities", "events", "satisfaction"] }
  ];
  const perspectives = [
    { key: "self", label: "本人の評価" },
    { key: "guardian", label: "保護者の評価" },
    { key: "objective", label: "客観的な情報" }
  ];
  const detailTabs = [
    { key: "basic", label: "基本情報" },
    { key: "commute", label: "通学" },
    { key: "cost", label: "費用" },
    { key: "club", label: "部活動" },
    { key: "pathway", label: "進路" },
    { key: "notes", label: "メモ" }
  ];
  const expenseCategories = [
    { key: "admission", label: "入学金" },
    { key: "tuition", label: "授業料" },
    { key: "facility", label: "施設設備費" },
    { key: "materials", label: "教材費" },
    { key: "uniform", label: "制服代" },
    { key: "commutePass", label: "通学定期代" },
    { key: "lunch", label: "昼食代" },
    { key: "club", label: "部活動費" },
    { key: "trips", label: "遠征費" },
    { key: "schoolTrip", label: "修学旅行費" },
    { key: "other", label: "その他費用" }
  ];

  const main = document.getElementById("main-content");
  const overlay = document.getElementById("overlay-root");
  const toastRoot = document.getElementById("toast-root");
  const nav = document.querySelector(".bottom-nav");
  const state = {
    db: null,
    schools: [],
    page: "home",
    compareIds: new Set(),
    ratingSchoolId: "",
    ratingCriterion: "environment",
    detailSchoolId: "",
    detailTab: "basic",
    detailRouteId: "",
    commuteNewRoute: false,
    expenseCategory: "admission",
    costMode: "actual",
    preferences: null,
    installPrompt: null,
    appInstalled: false,
    clubActivityId: "",
    clubNewActivity: false,
    pathwayRecordId: "",
    pathwayNewRecord: false,
    modal: null
  };

  const sampleSchools = [
    {
      name: "青葉みらい高校", address: "神奈川県横浜市青葉区", sector: "公立", course: "普通科・探究コース",
      deviation: 61, internalScore: "目安 38 / 45", examMethod: "一般選抜・特色検査", startTime: "08:35", officialUrl: "",
      briefingNotes: "学校公開で探究活動を見学予定。", memo: "学習と学校行事のバランスを確認したい。",
      isFavorite: true,
      ratings: {
        self: { environment: { stars: 4, comment: "静かに自習できそう。", evidence: "説明会で見学" }, club: { stars: 4, comment: "見学したい部活がある。", evidence: "" }, atmosphere: { stars: 5, comment: "生徒がいきいきしていた。", evidence: "文化祭" }, commute: { stars: 4, comment: "", evidence: "" }, satisfaction: { stars: 4, comment: "また行きたい。", evidence: "学校公開" } },
        guardian: { environment: { stars: 4, comment: "探究活動が充実している印象。", evidence: "学校案内" }, pathway: { stars: 4, comment: "", evidence: "" }, commute: { stars: 3, comment: "朝の乗換が少し気になる。", evidence: "経路検索の概算" } },
        objective: { environment: { stars: 4, comment: "説明会資料で確認。", evidence: "学校説明会資料" }, pathway: { stars: 4, comment: "", evidence: "学校案内（サンプル）" } }
      },
      demo: {
        departure: "7:26", commute: "49分", annualTransit: "約 86,000円", totalCost: "未入力",
        route: ["自宅出発", "最寄り駅", "電車・バス", "学校到着"], times: ["7:26", "7:38", "約34分", "8:15"],
        oneWay: "49分", roundTrip: "1時間38分", annualTime: "約 326時間",
        costs: ["未入力", "未入力", "未入力"], clubName: "吹奏楽部", clubDays: "週5日程度（サンプル）", clubInfo: "活動内容や費用は学校説明会で確認してください。",
        pathway: "進路データ未登録", pathwayInfo: "実績は学校ごとの詳細画面から年度・出典とあわせて登録できます。"
      }
    },
    {
      name: "港北学園高校", address: "神奈川県横浜市港北区", sector: "私立", course: "特進コース",
      deviation: 57, internalScore: "目安 34 / 45", examMethod: "推薦・一般入試", startTime: "08:20", officialUrl: "",
      briefingNotes: "授業料支援の適用条件を確認する。", memo: "通学時間と3年間の費用を比較したい。",
      isFavorite: false,
      ratings: {
        self: { environment: { stars: 4, comment: "", evidence: "" }, club: { stars: 3, comment: "活動日を聞く。", evidence: "学校案内" }, atmosphere: { stars: 4, comment: "", evidence: "" }, satisfaction: { stars: 4, comment: "", evidence: "" } },
        guardian: { environment: { stars: 4, comment: "", evidence: "" }, pathway: { stars: 4, comment: "", evidence: "説明会資料" }, commute: { stars: 4, comment: "", evidence: "" } },
        objective: { environment: { stars: 4, comment: "", evidence: "学校案内（サンプル）" } }
      },
      demo: {
        departure: "7:12", commute: "53分", annualTransit: "約 142,000円", totalCost: "未入力",
        route: ["自宅出発", "最寄り駅", "電車", "学校到着"], times: ["7:12", "7:24", "約38分", "8:05"],
        oneWay: "53分", roundTrip: "1時間46分", annualTime: "約 353時間",
        costs: ["未入力", "未入力", "未入力"], clubName: "サッカー部", clubDays: "活動日程は未確認", clubInfo: "活動日数、遠征頻度、年間費用などを確認してください。",
        pathway: "進路データ未登録", pathwayInfo: "進路実績は学校ごとの詳細画面で年度と出典を記録できます。"
      }
    },
    {
      name: "みなと総合高校", address: "神奈川県横浜市中区", sector: "公立", course: "総合学科",
      deviation: 53, internalScore: "目安 31 / 45", examMethod: "一般選抜", startTime: "08:45", officialUrl: "",
      briefingNotes: "コース選択の仕組みを質問する。", memo: "",
      isFavorite: false,
      ratings: {
        self: { environment: { stars: 3, comment: "", evidence: "" }, club: { stars: 5, comment: "体験で活動が楽しそうだった。", evidence: "部活動体験" }, atmosphere: { stars: 4, comment: "", evidence: "" }, satisfaction: { stars: 4, comment: "", evidence: "" } },
        guardian: { environment: { stars: 3, comment: "", evidence: "" }, pathway: { stars: 3, comment: "", evidence: "" }, commute: { stars: 4, comment: "", evidence: "" } },
        objective: { club: { stars: 4, comment: "", evidence: "学校説明会資料" } }
      },
      demo: {
        departure: "7:48", commute: "52分", annualTransit: "約 72,000円", totalCost: "未入力",
        route: ["自宅出発", "最寄り駅", "電車・徒歩", "学校到着"], times: ["7:48", "8:00", "約35分", "8:40"],
        oneWay: "52分", roundTrip: "1時間44分", annualTime: "約 346時間",
        costs: ["未入力", "未入力", "未入力"], clubName: "部活動を選択", clubDays: "活動日程は未確認", clubInfo: "希望する部活動の施設や指導体制を確認してください。",
        pathway: "進路データ未登録", pathwayInfo: "卒業後の進路や希望との適合度は学校ごとの詳細画面から登録できます。"
      }
    }
  ];

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  function isSafeOfficialUrl(value) {
    if (typeof value !== "string" || !/^https?:\/\//i.test(value)) return false;
    try {
      const url = new URL(value);
      return (url.protocol === "http:" || url.protocol === "https:") && !url.username && !url.password;
    } catch (error) {
      return false;
    }
  }

  function openDatabase() {
    return new Promise(function (resolve, reject) {
      if (!("indexedDB" in window)) {
        reject(new Error("このブラウザーではIndexedDBを利用できません。最新のブラウザーで開いてください。"));
        return;
      }
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = function () {
        const database = request.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          database.createObjectStore(STORE_NAME, { keyPath: "id" });
        }
        if (!database.objectStoreNames.contains(SETTINGS_STORE)) {
          database.createObjectStore(SETTINGS_STORE, { keyPath: "key" });
        }
      };
      request.onsuccess = function () {
        const database = request.result;
        database.onversionchange = function () {
          database.close();
          notify("保存形式が更新されました。他のタブで開いているアプリを再読み込みしてください。");
        };
        resolve(database);
      };
      request.onerror = function () { reject(request.error || new Error("データベースを開けませんでした。")); };
      request.onblocked = function () {
        notify("保存形式の更新を待っています。他のタブで開いているアプリを閉じると自動で続行します。");
      };
    });
  }

  function transaction(mode, action) {
    return new Promise(function (resolve, reject) {
      const tx = state.db.transaction(STORE_NAME, mode);
      const store = tx.objectStore(STORE_NAME);
      let result;
      try {
        result = action(store);
      } catch (error) {
        reject(error);
        return;
      }
      tx.oncomplete = function () { resolve(result && result.result); };
      tx.onerror = function () { reject(tx.error || new Error("データの読み書きに失敗しました。")); };
      tx.onabort = function () { reject(tx.error || new Error("データの保存が中断されました。")); };
    });
  }

  function loadSchools() {
    return new Promise(function (resolve, reject) {
      const request = state.db.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).getAll();
      request.onsuccess = function () { resolve(request.result || []); };
      request.onerror = function () { reject(request.error || new Error("学校情報を読み込めませんでした。")); };
    });
  }

  function defaultPreferences() {
    const weights = {};
    ["self", "guardian"].forEach(function (perspective) {
      weights[perspective] = {};
      preferenceDimensions.forEach(function (dimension) { weights[perspective][dimension.key] = 3; });
    });
    return { weights: weights };
  }

  function normalizePreferences(value) {
    const defaults = defaultPreferences();
    const storedWeights = value && value.weights || {};
    ["self", "guardian"].forEach(function (perspective) {
      preferenceDimensions.forEach(function (dimension) {
        const weight = storedWeights[perspective] && Number(storedWeights[perspective][dimension.key]);
        if (Number.isInteger(weight) && weight >= 0 && weight <= 5) {
          defaults.weights[perspective][dimension.key] = weight;
        }
      });
    });
    return defaults;
  }

  function loadPreferences() {
    return new Promise(function (resolve, reject) {
      const request = state.db.transaction(SETTINGS_STORE, "readonly").objectStore(SETTINGS_STORE).get(PREFERENCES_KEY);
      request.onsuccess = function () { resolve(normalizePreferences(request.result && request.result.value)); };
      request.onerror = function () { reject(request.error || new Error("重み付け設定を読み込めませんでした。")); };
    });
  }

  function persistPreferences() {
    return new Promise(function (resolve, reject) {
      const tx = state.db.transaction(SETTINGS_STORE, "readwrite");
      tx.objectStore(SETTINGS_STORE).put({ key: PREFERENCES_KEY, value: state.preferences });
      tx.oncomplete = resolve;
      tx.onerror = function () { reject(tx.error || new Error("重み付け設定を保存できませんでした。")); };
      tx.onabort = function () { reject(tx.error || new Error("重み付け設定の保存が中断されました。")); };
    });
  }

  function readSetting(key) {
    return new Promise(function (resolve, reject) {
      const request = state.db.transaction(SETTINGS_STORE, "readonly").objectStore(SETTINGS_STORE).get(key);
      request.onsuccess = function () { resolve(request.result || null); };
      request.onerror = function () { reject(request.error || new Error("設定を読み込めませんでした。")); };
    });
  }

  function setSampleDataInitialized() {
    return new Promise(function (resolve, reject) {
      const tx = state.db.transaction(SETTINGS_STORE, "readwrite");
      tx.objectStore(SETTINGS_STORE).put({ key: SAMPLE_INITIALIZED_KEY, value: true });
      tx.oncomplete = resolve;
      tx.onerror = function () { reject(tx.error || new Error("初回設定を保存できませんでした。")); };
      tx.onabort = function () { reject(tx.error || new Error("初回設定の保存が中断されました。")); };
    });
  }

  async function refreshSchools() {
    state.schools = await loadSchools();
    state.schools.sort(function (a, b) { return a.name.localeCompare(b.name, "ja"); });
    state.compareIds = new Set(Array.from(state.compareIds).filter(function (id) {
      return state.schools.some(function (school) { return school.id === id; });
    }));
    if (!state.ratingSchoolId || !state.schools.some(function (school) { return school.id === state.ratingSchoolId; })) {
      state.ratingSchoolId = state.schools[0] ? state.schools[0].id : "";
    }
    render();
  }

  async function seedSamplesIfEmpty() {
    const existing = await loadSchools();
    if (existing.length) {
      const initialized = await readSetting(SAMPLE_INITIALIZED_KEY);
      if (!initialized) await setSampleDataInitialized();
      return;
    }
    const initialized = await readSetting(SAMPLE_INITIALIZED_KEY);
    if (initialized && initialized.value) return;
    await new Promise(function (resolve, reject) {
      const tx = state.db.transaction([STORE_NAME, SETTINGS_STORE], "readwrite");
      const store = tx.objectStore(STORE_NAME);
      sampleSchools.forEach(function (school, index) {
        store.add(Object.assign({ id: makeId(), sample: true, sampleOrder: index }, school));
      });
      tx.objectStore(SETTINGS_STORE).put({ key: SAMPLE_INITIALIZED_KEY, value: true });
      tx.oncomplete = resolve;
      tx.onerror = function () { reject(tx.error || new Error("サンプルデータを登録できませんでした。")); };
      tx.onabort = function () { reject(tx.error || new Error("サンプルデータの登録が中断されました。")); };
    });
  }

  function isObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function validateBackup(payload) {
    if (!isObject(payload) || payload.format !== BACKUP_FORMAT) {
      throw new Error("SCHOOL COMPASSのバックアップファイルではありません。");
    }
    if (payload.version !== BACKUP_VERSION) {
      throw new Error("対応していないバックアップ形式です（version " + String(payload.version) + "）。");
    }
    if (typeof payload.exportedAt !== "string" || Number.isNaN(Date.parse(payload.exportedAt))) {
      throw new Error("バックアップの作成日時が正しくありません。");
    }
    if (!Array.isArray(payload.schools)) throw new Error("学校データの一覧が見つかりません。");
    if (!isObject(payload.preferences) || !isObject(payload.preferences.weights)) {
      throw new Error("重要度設定が見つからないか、形式が正しくありません。");
    }

    const schoolIds = new Set();
    const collectionPaths = [
      ["commute", "routes"],
      ["expenses", "items"],
      ["expenses", "supportScenarios"],
      ["club", "activities"],
      ["pathway", "records"]
    ];
    payload.schools.forEach(function (school, index) {
      const label = "学校データ " + (index + 1);
      if (!isObject(school) || typeof school.id !== "string" || !school.id.trim() ||
          typeof school.name !== "string" || !school.name.trim()) {
        throw new Error(label + "に有効な学校IDまたは学校名がありません。");
      }
      if (school.officialUrl != null &&
          (typeof school.officialUrl !== "string" ||
           (school.officialUrl.trim() && !isSafeOfficialUrl(school.officialUrl.trim())))) {
        throw new Error(label + "の公式サイトURLは http:// または https:// から始まる有効なURLである必要があります。");
      }
      if (schoolIds.has(school.id)) throw new Error("学校IDが重複しています: " + school.name);
      schoolIds.add(school.id);

      ["commute", "expenses", "club", "pathway", "ratings"].forEach(function (key) {
        if (school[key] != null && !isObject(school[key])) {
          throw new Error(label + "の「" + key + "」の形式が正しくありません。");
        }
      });
      collectionPaths.forEach(function (path) {
        const group = school[path[0]];
        if (!group || group[path[1]] == null) return;
        if (!Array.isArray(group[path[1]]) || !group[path[1]].every(isObject)) {
          throw new Error(label + "の「" + path[0] + "." + path[1] + "」の形式が正しくありません。");
        }
      });
      if (school.ratings) {
        perspectives.forEach(function (perspective) {
          const group = school.ratings[perspective.key];
          if (group != null && !isObject(group)) {
            throw new Error(label + "の評価データの形式が正しくありません。");
          }
          if (!group) return;
          Object.keys(group).forEach(function (criterion) {
            const rating = group[criterion];
            if (!isObject(rating) ||
                (rating.stars != null && (!Number.isInteger(rating.stars) || rating.stars < 1 || rating.stars > 5)) ||
                (rating.comment != null && typeof rating.comment !== "string") ||
                (rating.evidence != null && typeof rating.evidence !== "string")) {
              throw new Error(label + "の評価内容が正しくありません。");
            }
          });
        });
      }
    });

    ["self", "guardian"].forEach(function (perspective) {
      const weights = payload.preferences.weights[perspective];
      if (!isObject(weights)) throw new Error("本人・保護者の重要度設定が不足しています。");
      preferenceDimensions.forEach(function (dimension) {
        const value = weights[dimension.key];
        if (!Number.isInteger(value) || value < 0 || value > 5) {
          throw new Error("重要度「" + dimension.label + "」は0〜5の整数である必要があります。");
        }
      });
    });
    return {
      schools: payload.schools,
      preferences: normalizePreferences(payload.preferences)
    };
  }

  function replaceStoredData(schools, preferences) {
    return new Promise(function (resolve, reject) {
      const tx = state.db.transaction([STORE_NAME, SETTINGS_STORE], "readwrite");
      const schoolStore = tx.objectStore(STORE_NAME);
      const settingsStore = tx.objectStore(SETTINGS_STORE);
      schoolStore.clear();
      schools.forEach(function (school) { schoolStore.put(school); });
      settingsStore.clear();
      settingsStore.put({ key: PREFERENCES_KEY, value: preferences });
      settingsStore.put({ key: SAMPLE_INITIALIZED_KEY, value: true });
      tx.oncomplete = resolve;
      tx.onerror = function () { reject(tx.error || new Error("データを保存できませんでした。")); };
      tx.onabort = function () { reject(tx.error || new Error("データの保存が中断されました。")); };
    });
  }

  function clearStoredData() {
    return new Promise(function (resolve, reject) {
      const tx = state.db.transaction([STORE_NAME, SETTINGS_STORE], "readwrite");
      tx.objectStore(STORE_NAME).clear();
      const settingsStore = tx.objectStore(SETTINGS_STORE);
      settingsStore.clear();
      settingsStore.put({ key: SAMPLE_INITIALIZED_KEY, value: true });
      tx.oncomplete = resolve;
      tx.onerror = function () { reject(tx.error || new Error("データを削除できませんでした。")); };
      tx.onabort = function () { reject(tx.error || new Error("データの削除が中断されました。")); };
    });
  }

  function readFileAsText(file) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || "")); };
      reader.onerror = function () { reject(reader.error || new Error("ファイルを読み込めませんでした。")); };
      reader.readAsText(file);
    });
  }

  function exportBackup() {
    try {
      const backup = {
        format: BACKUP_FORMAT,
        version: BACKUP_VERSION,
        exportedAt: new Date().toISOString(),
        schools: state.schools,
        preferences: state.preferences
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "school-compass-backup-" + new Date().toISOString().slice(0, 10) + ".json";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      notify("バックアップをダウンロードしました。安全な場所に保管してください。");
    } catch (error) {
      console.error("Unable to export backup:", error);
      notify("バックアップを作成できませんでした。 " + (error.message || ""), true);
    }
  }

  async function importBackup(file) {
    if (!file) return;
    try {
      const contents = (await readFileAsText(file)).replace(/^\uFEFF/, "");
      const backup = validateBackup(JSON.parse(contents));
      if (!window.confirm("バックアップの学校情報と重要度設定で、現在のデータをすべて置き換えます。続けますか？")) return;
      await replaceStoredData(backup.schools, backup.preferences);
      state.preferences = backup.preferences;
      state.compareIds.clear();
      await refreshSchools();
      notify("バックアップを復元しました。");
    } catch (error) {
      console.error("Unable to import backup:", error);
      notify("バックアップを復元できませんでした。 " + (error.message || ""), true);
    }
  }

  async function deleteAllData() {
    if (!window.confirm("学校情報・評価・通学・費用・部活動・進路・重要度設定をすべて削除します。この操作は取り消せません。事前にバックアップしましたか？")) return;
    try {
      await clearStoredData();
      state.preferences = defaultPreferences();
      state.compareIds.clear();
      state.detailSchoolId = "";
      await refreshSchools();
      notify("端末内のデータを削除しました。");
    } catch (error) {
      console.error("Unable to delete all data:", error);
      notify("データを削除できませんでした。 " + (error.message || ""), true);
    }
  }

  async function installApp() {
    if (!state.installPrompt) {
      notify("Safariは共有メニュー、Androidはブラウザーのメニューからホーム画面に追加できます。");
      return;
    }
    const prompt = state.installPrompt;
    state.installPrompt = null;
    try {
      await prompt.prompt();
      const result = await prompt.userChoice;
      if (result.outcome === "accepted") notify("ホーム画面への追加を開始しました。");
      render();
    } catch (error) {
      console.error("Unable to prompt app installation:", error);
      notify("インストール画面を開けませんでした。ブラウザーのメニューからお試しください。", true);
    }
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator) || !window.isSecureContext || window.location.protocol === "file:") return;
    navigator.serviceWorker.register("./sw.js").catch(function (error) {
      console.error("Unable to register service worker:", error);
      notify("オフライン利用の準備に失敗しました。ページを再読み込みしてください。", true);
    });
  }

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
    return "school-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }

  function notify(message, isError) {
    toastRoot.innerHTML = '<div class="toast' + (isError ? " error" : "") + '" role="status">' + escapeHtml(message) + "</div>";
    window.clearTimeout(notify.timer);
    notify.timer = window.setTimeout(function () { toastRoot.innerHTML = ""; }, 4200);
  }

  function showFatalError(error) {
    console.error("SCHOOL COMPASS initialization failed:", error);
    main.innerHTML = '<div class="error-state" role="alert"><strong>学校情報を利用できません</strong><p>' + escapeHtml(error.message || "データベースの初期化に失敗しました。") + '</p><button class="button button-secondary" type="button" data-action="retry">再読み込み</button></div>';
  }

  function averageRating(school) {
    const values = [];
    perspectives.forEach(function (perspective) {
      const group = school.ratings && school.ratings[perspective.key];
      criteria.forEach(function (criterion) {
        const entry = group && group[criterion.key];
        if (entry && Number.isInteger(entry.stars) && entry.stars >= 1 && entry.stars <= 5) values.push(entry.stars);
      });
    });
    if (!values.length) return null;
    return { average: values.reduce(function (sum, value) { return sum + value; }, 0) / values.length, count: values.length };
  }

  function schoolById(id) {
    return state.schools.find(function (school) { return school.id === id; });
  }

  function render() {
    nav.querySelectorAll("[data-page]").forEach(function (button) {
      button.classList.toggle("active", button.dataset.page === state.page);
    });
    if (state.page === "home") renderHome();
    else if (state.page === "compare") renderCompare();
    else if (state.page === "schools") renderSchools();
    else if (state.page === "ratings") renderRatings();
  }

  function renderHome() {
    const favorites = state.schools.filter(function (school) { return school.isFavorite; }).length;
    const totalRatings = state.schools.reduce(function (sum, school) {
      const average = averageRating(school);
      return sum + (average ? average.count : 0);
    }, 0);
    const cards = state.schools.map(function (school) {
      const rating = averageRating(school);
      return '<article class="school-card">' +
        '<div class="school-card-top"><div class="school-tags"><span class="school-type">' + escapeHtml(school.sector || "種別未登録") + '</span>' + (school.sample ? '<span class="sample-pill">画面サンプル</span>' : "") + '</div>' +
        '<button class="favorite-button' + (school.isFavorite ? " is-favorite" : "") + '" type="button" data-action="favorite" data-id="' + escapeHtml(school.id) + '" aria-label="' + (school.isFavorite ? "お気に入りを解除" : "お気に入りに追加") + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 20-1.4-1.3C5.6 14.2 2.5 11.4 2.5 8A5.2 5.2 0 0 1 7.8 2.8c1.6 0 3.2.8 4.2 2 1-1.2 2.6-2 4.2-2A5.2 5.2 0 0 1 21.5 8c0 3.4-3.1 6.2-8.1 10.7L12 20Z"/></svg></button></div>' +
        '<h3 class="school-name">' + escapeHtml(school.name) + '</h3><p class="school-course">' + escapeHtml(school.course || "学科・コース未登録") + '</p>' +
        '<div class="school-metrics"><div><span class="metric-label">偏差値</span><strong class="metric-value">' + numberOrDash(school.deviation) + '<small>' + (school.deviation == null || school.deviation === "" ? "" : "目安") + '</small></strong></div>' +
        '<div><span class="metric-label">始業時間</span><strong class="metric-value">' + escapeHtml(normalizeClock(school.startTime) || "未登録") + '</strong></div></div>' +
        '<div class="rating-summary"><span class="rating-summary-label">記録済み評価の平均</span><strong class="rating-summary-value">' +
        (rating ? '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m10 1.5 2.6 5.2 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.2-4.1 5.8-.8L10 1.5Z"/></svg>' + rating.average.toFixed(1) + '<small>(' + rating.count + ')</small>' : '<span class="rating-summary-label">未評価</span>') +
        '</strong></div><div class="card-actions"><button class="button button-secondary" type="button" data-action="detail" data-id="' + escapeHtml(school.id) + '">詳細を見る</button>' +
        '<button class="button button-primary" type="button" data-action="compare-one" data-id="' + escapeHtml(school.id) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V9m8 11V4m8 16v-8M2 20h20"/></svg>比較に追加</button></div></article>';
    }).join("");

    main.innerHTML = '<section class="hero"><div class="hero-content"><p class="hero-kicker"><span></span>YOUR NEXT CHAPTER STARTS HERE</p>' +
      '<h1>未来につながる、<br>納得できる学校選び。</h1><p>偏差値だけでは見えない通学や学校生活も。<br>家族それぞれの視点で、選択肢を整理しましょう。</p></div>' +
      '<div class="hero-art" aria-hidden="true"><svg viewBox="0 0 160 130"><circle class="sun" cx="113" cy="31" r="20"/><path class="route" d="M28 105c16-34 34 8 52-20 12-19 18-4 32-27"/><circle class="pin" cx="28" cy="105" r="5"/><path class="building" d="M91 59 119 43l28 16v49H91V59Z"/><path class="building" d="M85 60h68"/><path class="window" d="M99 68h8v8h-8zm18 0h8v8h-8zm18 0h6v8h-6zM99 84h8v8h-8zm18 0h8v8h-8zm18 0h6v8h-6zM111 98h15v10h-15z"/></svg></div></section>' +
      '<section class="stat-row" aria-label="登録状況"><div class="stat-card"><span class="stat-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 9 9-6 9 6v11H3V9Z"/><path d="M9 20v-7h6v7"/></svg></span><div><span class="stat-label">登録した学校</span><strong class="stat-value">' + state.schools.length + '<small>校</small></strong></div></div>' +
      '<div class="stat-card"><span class="stat-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 20-1.4-1.3C5.6 14.2 2.5 11.4 2.5 8A5.2 5.2 0 0 1 7.8 2.8c1.6 0 3.2.8 4.2 2 1-1.2 2.6-2 4.2-2A5.2 5.2 0 0 1 21.5 8c0 3.4-3.1 6.2-8.1 10.7L12 20Z"/></svg></span><div><span class="stat-label">お気に入り</span><strong class="stat-value">' + favorites + '<small>校</small></strong></div></div>' +
      '<div class="stat-card"><span class="stat-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/></svg></span><div><span class="stat-label">記録した評価</span><strong class="stat-value">' + totalRatings + '<small>件</small></strong></div></div></section>' +
      '<section><div class="section-heading"><div><h2>志望校リスト</h2><p>あなたのペースで、一校ずつ整理していきましょう。</p></div><button class="button button-secondary" type="button" data-action="go-compare">比較を見る <span aria-hidden="true">→</span></button></div>' +
      (cards ? '<div class="school-grid">' + cards + '</div>' : '<div class="empty-state"><strong>まずは気になる学校を登録しましょう</strong>学校の基本情報は後からいつでも編集できます。</div>') +
      '<div class="reassurance"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></svg><span>初回利用時は3校の架空サンプルが入っています。学校情報や評価はこの端末内に保存され、外部送信や自動ランキングは行いません。評価の平均は参考表示で、進路を自動で決めるものではありません。</span></div></section>' +
      '<section class="backup-panel" aria-labelledby="backup-heading"><div class="backup-panel-copy"><p class="eyebrow">PRIVACY &amp; BACKUP</p><h2 id="backup-heading">データは端末内だけに。</h2><p>学校情報・評価・重要度設定をJSONに保存し、必要なときに復元できます。データは外部へ送信されません。</p></div>' +
      '<div class="backup-actions"><button class="button button-secondary" type="button" data-action="backup-export">JSONを書き出す</button><button class="button button-secondary" type="button" data-action="backup-import">バックアップを復元</button>' +
      (state.installPrompt ? '<button class="button button-primary" type="button" data-action="install-app">アプリをインストール</button>' : state.appInstalled ? '<span class="installed-label">ホーム画面に追加済み</span>' : "") +
      '<button class="button button-danger" type="button" data-action="delete-all-data">全データを削除</button></div>' +
      '<p class="backup-warning"><strong>バックアップの注意：</strong>JSONには学校名やメモなどの情報が含まれます。ファイルを安全な場所に保管し、共有端末や第三者に渡さないでください。復元すると現在のデータは置き換わります。</p>' +
      '<p class="install-hint">ホーム画面への追加：iPhone/iPadはSafariの共有メニューから「ホーム画面に追加」、AndroidはChromeのメニューから「アプリをインストール」または「ホーム画面に追加」を選びます。PWA機能にはHTTPSまたはlocalhostでの起動が必要です。</p>' +
      '<input id="backup-file-input" type="file" accept=".json,application/json" hidden></section>';
  }

  function numberOrDash(value) {
    if (value == null || value === "" || !Number.isFinite(Number(value))) return "—";
    return escapeHtml(value);
  }

  function formatClock(totalMinutes) {
    const minutes = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
    return String(Math.floor(minutes / 60)).padStart(2, "0") + ":" + String(minutes % 60).padStart(2, "0");
  }

  function formatDuration(totalMinutes) {
    const minutes = Math.max(0, Math.round(totalMinutes));
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    if (hours && remainder) return hours + "時間" + remainder + "分";
    if (hours) return hours + "時間";
    return remainder + "分";
  }

  function normalizeClock(value) {
    const match = String(value || "").match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return "";
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours > 23 || minutes > 59) return "";
    return String(hours).padStart(2, "0") + ":" + String(minutes).padStart(2, "0");
  }

  function calculateCommute(school, route) {
    const startTime = school && normalizeClock(school.startTime);
    if (!startTime || !route) return null;
    const transit = Number(route.transitMinutes);
    const homeWalk = Number(route.homeWalkMinutes);
    const schoolWalk = Number(route.schoolWalkMinutes);
    const buffer = Number(route.arrivalBufferMinutes);
    const daysPerWeek = Number(route.daysPerWeek);
    const schoolDaysPerYear = Number(route.schoolDaysPerYear);
    const numbers = [transit, homeWalk, schoolWalk, buffer, daysPerWeek, schoolDaysPerYear];
    if (!numbers.every(Number.isFinite) || numbers.some(function (value) { return value < 0; })) return null;
    if (daysPerWeek < 1 || daysPerWeek > 7 || schoolDaysPerYear < 1 || schoolDaysPerYear > 365) return null;
    const parts = startTime.split(":").map(Number);
    const startMinutes = parts[0] * 60 + parts[1];
    const oneWayMinutes = transit + homeWalk + schoolWalk;
    const arrivalMinutes = startMinutes - buffer;
    const roundTripMinutes = oneWayMinutes * 2;
    const annualMinutes = roundTripMinutes * schoolDaysPerYear;
    return {
      startTime: startTime,
      arrivalTarget: formatClock(arrivalMinutes),
      departure: formatClock(arrivalMinutes - oneWayMinutes),
      homeStationTime: formatClock(arrivalMinutes - oneWayMinutes + homeWalk),
      schoolStationTime: formatClock(arrivalMinutes - schoolWalk),
      oneWayMinutes: oneWayMinutes,
      roundTripMinutes: roundTripMinutes,
      weeklyMinutes: roundTripMinutes * daysPerWeek,
      monthlyMinutes: Math.round(annualMinutes / 12),
      annualMinutes: annualMinutes
    };
  }

  function stationLabel(name) {
    const value = String(name || "").trim();
    return /(?:駅|バス停)$/.test(value) ? value : value + "駅";
  }

  function formatYen(amount) {
    if (!Number.isSafeInteger(amount) || amount < 0) return "未入力";
    return amount.toLocaleString("ja-JP") + "円";
  }

  function summarizeExpenses(school) {
    const expenses = school && school.expenses || {};
    const items = Array.isArray(expenses.items) ? expenses.items : [];
    const entries = {};
    const yearTotals = [0, 0, 0];
    const yearCounts = [0, 0, 0];
    expenseCategories.forEach(function (category) {
      [1, 2, 3].forEach(function (year) {
        const item = items.find(function (entry) {
          return entry.category === category.key && entry.year === year &&
            Number.isSafeInteger(entry.amount) && entry.amount >= 0;
        });
        if (!item) return;
        entries[category.key + ":" + year] = item;
        yearTotals[year - 1] += item.amount;
        yearCounts[year - 1] += 1;
      });
    });
    return {
      expenses: expenses,
      items: items,
      entries: entries,
      yearTotals: yearTotals,
      yearCounts: yearCounts,
      inputCount: yearCounts.reduce(function (sum, count) { return sum + count; }, 0),
      complete: Object.keys(entries).length === expenseCategories.length * 3,
      total: yearTotals.reduce(function (sum, value) { return sum + value; }, 0)
    };
  }

  function getSupportScenario(expenses) {
    const scenarios = expenses && Array.isArray(expenses.supportScenarios) ? expenses.supportScenarios : [];
    return scenarios.length ? scenarios[0] : null;
  }

  function getClubActivities(school) {
    return school && school.club && Array.isArray(school.club.activities) ? school.club.activities : [];
  }

  function getPathwayRecords(school) {
    return school && school.pathway && Array.isArray(school.pathway.records) ? school.pathway.records : [];
  }

  function latestPathwayRecord(school) {
    return getPathwayRecords(school).slice().sort(function (a, b) { return Number(b.year) - Number(a.year); })[0] || null;
  }

  function getDimensionRating(school, perspective, dimension) {
    const ratings = school && school.ratings && school.ratings[perspective] || {};
    const values = dimension.criteria.map(function (criterionKey) {
      const entry = ratings[criterionKey];
      return entry && Number.isInteger(entry.stars) && entry.stars >= 1 && entry.stars <= 5 ? entry.stars : null;
    }).filter(function (value) { return value !== null; });
    if (!values.length) return null;
    return values.reduce(function (sum, value) { return sum + value; }, 0) / values.length;
  }

  function weightedProfileScore(school, perspective) {
    const weights = state.preferences && state.preferences.weights[perspective] || {};
    let weightedTotal = 0;
    let weightTotal = 0;
    let dimensionsUsed = 0;
    preferenceDimensions.forEach(function (dimension) {
      const weight = weights[dimension.key];
      const rating = getDimensionRating(school, perspective, dimension);
      if (!Number.isInteger(weight) || weight <= 0 || rating === null) return;
      weightedTotal += weight * rating;
      weightTotal += weight;
      dimensionsUsed += 1;
    });
    return {
      score: weightTotal ? weightedTotal / weightTotal : null,
      dimensionsUsed: dimensionsUsed,
      dimensionsTotal: preferenceDimensions.length
    };
  }

  function renderPreferencesPanel() {
    const profileMarkup = [
      { key: "self", label: "本人が重視する項目" },
      { key: "guardian", label: "保護者が重視する項目" }
    ].map(function (profile) {
      const fields = preferenceDimensions.map(function (dimension) {
        const selectedWeight = state.preferences.weights[profile.key][dimension.key];
        const options = [0, 1, 2, 3, 4, 5].map(function (weight) {
          const label = weight === 0 ? "0 · 含めない" : weight + " · " + (weight <= 2 ? "低" : weight === 3 ? "中" : "高");
          return '<option value="' + weight + '"' + (weight === selectedWeight ? " selected" : "") + '>' + label + '</option>';
        }).join("");
        return '<label class="weight-field"><span>' + dimension.label + '</span><select data-preference-weight="true" data-perspective="' + profile.key + '" data-dimension="' + dimension.key + '">' + options + '</select></label>';
      }).join("");
      return '<fieldset class="weight-profile"><legend>' + profile.label + '</legend><div class="weight-fields">' + fields + '</div></fieldset>';
    }).join("");
    return '<section class="weighted-preferences"><div class="weighted-preferences-heading"><div><p class="eyebrow">PERSONAL PRIORITIES</p><h2>大切にしたいことを、評価に反映。</h2><p>各項目を0〜5で設定。0は計算から除外し、変更はこの端末に自動保存されます。</p></div></div>' +
      '<div class="weight-profiles">' + profileMarkup + '</div>' +
      '<p class="weight-formula"><strong>計算方法：</strong>各項目の星評価×重要度の合計 ÷ 評価済み項目の重要度合計。未評価項目は分子・分母から除外し、費用は本人/保護者が付けた「費用負担との相性」の星を使います。学校生活は雰囲気・施設・行事・本人満足度の評価平均です。参考値であり、学校の順位付けや自動決定には使いません。</p></section>';
  }

  function renderCompare() {
    const selected = state.schools.filter(function (school) { return state.compareIds.has(school.id); });
    const chips = state.schools.map(function (school) {
      return '<label class="selection-chip"><input type="checkbox" data-action="compare-toggle" data-id="' + escapeHtml(school.id) + '"' + (state.compareIds.has(school.id) ? " checked" : "") + '><span>' + escapeHtml(school.name) + "</span></label>";
    }).join("");
    const columns = selected.map(function (school) {
      const routes = school.commute && Array.isArray(school.commute.routes) ? school.commute.routes : [];
      const primaryRoute = routes[0];
      const commute = calculateCommute(school, primaryRoute);
      const demo = school.demo || {};
      const costs = summarizeExpenses(school);
      const firstYearTransit = costs.entries["commutePass:1"];
      const annualTransitCost = firstYearTransit
        ? formatYen(firstYearTransit.amount)
        : costs.inputCount === 0 && school.sample && !primaryRoute
          ? demo.annualTransit || "未入力"
          : "未入力";
      const threeYearCost = costs.inputCount
        ? formatYen(costs.total) + (costs.complete ? "" : "（小計）")
        : demo.totalCost || "未入力";
      const desiredClubs = getClubActivities(school).filter(function (activity) { return activity.desired; });
      const clubSummary = desiredClubs.length
        ? desiredClubs.map(function (activity) { return activity.name; }).join("、")
        : getClubActivities(school).length ? "希望登録なし" : "未登録";
      const pathway = latestPathwayRecord(school);
      const scoreCell = function (perspective, label) {
        const result = weightedProfileScore(school, perspective);
        const score = result.score === null ? "未算出" : result.score.toFixed(1) + " / 5";
        const note = result.score === null ? "評価を記録" : result.dimensionsUsed + "/" + result.dimensionsTotal + "項目";
        return '<div class="comparison-cell weighted-score-cell"><strong>' + escapeHtml(score) + '</strong><small>' + label + " · " + note + '</small></div>';
      };
      const ratingCell = function (perspectiveKeys, criterionKeys) {
        return '<div class="comparison-cell"><span class="rating-cell-content">' + comparisonRatingSummary(school, perspectiveKeys, criterionKeys) + "</span></div>";
      };
      return '<div class="comparison-school"><div class="comparison-school-head"><div class="school-tags"><div class="comparison-school-type">' + escapeHtml(school.sector || "種別未登録") + '</div>' + (school.sample ? '<span class="sample-pill">サンプル</span>' : "") + '</div><h3>' + escapeHtml(school.name) + '</h3><p>' + escapeHtml(school.course || "コース未登録") + '</p><div class="comparison-deviation">' + numberOrDash(school.deviation) + '<small>偏差値</small></div></div>' +
        '<div class="comparison-cell"><strong>' + escapeHtml(normalizeClock(school.startTime) || "未登録") + '</strong><small>始業</small></div>' +
        '<div class="comparison-cell"><strong>' + escapeHtml(commute ? commute.departure : primaryRoute ? "未入力" : demo.departure || "未登録") + '</strong><small>出発</small></div>' +
        '<div class="comparison-cell"><strong>' + escapeHtml(commute ? formatDuration(commute.oneWayMinutes) : primaryRoute ? "未入力" : demo.oneWay || "未入力") + '</strong><small>片道</small></div>' +
        '<div class="comparison-cell"><strong>' + escapeHtml(annualTransitCost) + '</strong><small>年間交通費</small></div>' +
        '<div class="comparison-cell"><strong>' + escapeHtml(threeYearCost) + '</strong><small>' + (costs.inputCount && !costs.complete ? "3年間小計" : "3年間総費用") + '</small></div>' +
        ratingCell(["self", "guardian", "objective"], ["club"]) +
        '<div class="comparison-cell"><strong>' + escapeHtml(clubSummary) + '</strong><small>希望する部活動</small></div>' +
        ratingCell(["self", "guardian", "objective"], ["pathway"]) +
        '<div class="comparison-cell"><strong>' + escapeHtml(pathway ? String(pathway.year) + "年度" : "未登録") + '</strong><small>' + escapeHtml(pathway ? pathway.fitStars ? "適合度 " + pathway.fitStars + "/5" : "出典登録済み" : "進路データ年度") + '</small></div>' +
        ratingCell(["self", "guardian", "objective"], ["atmosphere", "events"]) +
        ratingCell(["self"], criteria.map(function (criterion) { return criterion.key; })) +
        ratingCell(["guardian"], criteria.map(function (criterion) { return criterion.key; })) +
        scoreCell("self", "本人") + scoreCell("guardian", "保護者") + "</div>";
    }).join("");
    main.innerHTML = '<div class="compare-toolbar"><div class="compare-toolbar-copy"><p class="eyebrow">SIDE BY SIDE</p><h1>違いを並べて、考える。</h1><p class="page-subtitle">比べる学校を選んでください。スマートフォンでは横にスクロールできます。<br>空欄は未登録・未評価です。学校ごとに情報の確かさや出典も確認しましょう。</p></div><button class="button button-primary" type="button" data-action="new-school"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>学校を追加</button></div>' +
      renderPreferencesPanel() +
      '<div class="selection-bar" aria-label="比較対象の学校">' + (chips || '<span class="page-subtitle">学校を登録すると、ここで比較できます。</span>') + '</div>' +
      '<section class="comparison-wrap" aria-label="学校比較表"><div class="comparison-grid" style="--school-count:' + Math.max(selected.length, 1) + '">' +
      '<div class="comparison-labels"><div class="comparison-label-head">学校ごとの情報を<br>横に並べて比較</div><div class="comparison-label">始業時間</div><div class="comparison-label">出発時刻</div><div class="comparison-label">片道通学時間</div><div class="comparison-label">年間交通費</div><div class="comparison-label">3年間総費用</div><div class="comparison-label">部活動評価</div><div class="comparison-label">希望する部活動</div><div class="comparison-label">進路評価</div><div class="comparison-label">進路データ年度</div><div class="comparison-label">学校生活評価</div><div class="comparison-label">本人の評価</div><div class="comparison-label">保護者の評価</div><div class="comparison-label">本人の重み付け参考値</div><div class="comparison-label">保護者の重み付け参考値</div></div>' +
      (columns || '<div class="no-selection">比較する学校を選ぶと、ここに項目が並びます。</div>') + '</div></section>' +
      '<div class="comparison-footer"><span><strong>比較は、話し合いのきっかけに。</strong>初期の3校と通学時間・交通費は操作確認用のサンプルです。総合順位は表示しません。星のない項目は未評価であり、評価1つとは異なります。</span><button class="button button-text" type="button" data-action="go-ratings">評価を見直す →</button></div>';
  }

  function comparisonRatingSummary(school, perspectiveKeys, criterionKeys) {
    const values = [];
    perspectiveKeys.forEach(function (perspectiveKey) {
      const recorded = school.ratings && school.ratings[perspectiveKey] || {};
      criterionKeys.forEach(function (criterionKey) {
        const entry = recorded[criterionKey];
        if (entry && Number.isInteger(entry.stars) && entry.stars >= 1 && entry.stars <= 5) values.push(entry.stars);
      });
    });
    if (!values.length) return '<span class="compare-stars"><span class="empty-star">未評価</span></span>';
    const average = values.reduce(function (sum, value) { return sum + value; }, 0) / values.length;
    return '<span class="compare-stars">' + "★".repeat(Math.round(average)) + '<span class="empty-star">' + "☆".repeat(5 - Math.round(average)) + '</span></span><small>平均 ' + average.toFixed(1) + "</small>";
  }

  function renderSchools() {
    const rows = state.schools.map(function (school) {
      return '<article class="school-list-row"><div class="school-list-main"><span class="school-monogram" aria-hidden="true">' + escapeHtml(school.name.slice(0, 1)) + '</span><div><h3>' + escapeHtml(school.name) + '</h3><p>' + escapeHtml(school.sector || "種別未登録") + ' · ' + escapeHtml(school.course || "コース未登録") + ' · 偏差値 ' + numberOrDash(school.deviation) + '</p></div></div><div class="school-list-actions"><button class="icon-button" type="button" data-action="detail" data-id="' + escapeHtml(school.id) + '" aria-label="詳細を見る"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/></svg></button><button class="icon-button" type="button" data-action="edit" data-id="' + escapeHtml(school.id) + '" aria-label="編集"><svg viewBox="0 0 24 24"><path d="m14 5 5 5M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"/></svg></button><button class="icon-button danger" type="button" data-action="delete" data-id="' + escapeHtml(school.id) + '" aria-label="削除"><svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/></svg></button></div></article>';
    }).join("");
    main.innerHTML = '<div class="page-heading"><div><p class="eyebrow">YOUR SCHOOL LIST</p><h1>学校を整理する。</h1><p class="page-subtitle">学校情報はいつでも編集できます。まだ確認していない情報は空欄のままで大丈夫です。</p></div><button class="button button-primary" type="button" data-action="new-school"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>学校を追加</button></div>' +
      '<div class="school-list">' + (rows || '<div class="empty-state"><strong>まだ学校が登録されていません</strong>気になる学校を登録して比較を始めましょう。</div>') + '</div>';
  }

  function renderRatings() {
    const school = schoolById(state.ratingSchoolId);
    const criterion = criteria.find(function (item) { return item.key === state.ratingCriterion; }) || criteria[0];
    const picker = state.schools.map(function (item) {
      return '<option value="' + escapeHtml(item.id) + '"' + (item.id === state.ratingSchoolId ? " selected" : "") + '>' + escapeHtml(item.name) + '</option>';
    }).join("");
    const categories = criteria.map(function (item) {
      const count = school ? perspectives.reduce(function (sum, perspective) {
        const rating = school.ratings && school.ratings[perspective.key] && school.ratings[perspective.key][item.key];
        return sum + (rating && Number.isInteger(rating.stars) ? 1 : 0);
      }, 0) : 0;
      return '<button class="rating-category' + (item.key === state.ratingCriterion ? " active" : "") + '" type="button" data-action="rating-category" data-key="' + item.key + '"><span>' + item.label + '</span><span class="rating-category-count">' + count + '/3</span></button>';
    }).join("");
    const ratingCards = school ? perspectives.map(function (perspective) {
      const entry = school.ratings && school.ratings[perspective.key] && school.ratings[perspective.key][criterion.key] || {};
      const rated = Number.isInteger(entry.stars) && entry.stars >= 1 && entry.stars <= 5;
      const stars = '<div class="rating-stars" role="group" aria-label="' + perspective.label + ' ' + criterion.label + '">' +
        [1,2,3,4,5].map(function (value) {
          return '<button class="rating-star' + (rated && value <= entry.stars ? " active" : "") + '" type="button" data-action="rate" data-perspective="' + perspective.key + '" data-value="' + value + '" aria-label="' + value + 'つ星"' + (rated && value === entry.stars ? ' aria-pressed="true"' : ' aria-pressed="false"') + '>★</button>';
        }).join("") + (rated ? '<button class="button button-text rating-clear" type="button" data-action="clear-rating" data-perspective="' + perspective.key + '">未評価に戻す</button>' : '<span class="rating-unrated">未評価</span>') + '</div>' +
        '<label class="rating-input-label" for="comment-' + perspective.key + '">評価の根拠・コメント</label><textarea class="rating-comment" id="comment-' + perspective.key + '" data-comment="' + perspective.key + '" placeholder="何を見て、どう感じましたか？">' + escapeHtml(entry.comment || (entry.evidence ? "根拠: " + entry.evidence : "")) + '</textarea>' +
        '<div class="rating-save-row"><button class="button button-secondary" type="button" data-action="save-comment" data-perspective="' + perspective.key + '">コメントを保存</button></div>';
      return '<section class="perspective-card"><h3>' + perspective.label + '</h3>' + stars + '</section>';
    }).join("") : '<div class="empty-state"><strong>学校を登録すると評価できます</strong></div>';
    main.innerHTML = '<div class="page-heading"><div><p class="eyebrow">A SPACE FOR EVERY VIEW</p><h1>それぞれの視点を、記録する。</h1><p class="page-subtitle">本人・保護者・客観情報の評価を分けて保存します。星1つと未評価は別の状態です。</p></div></div>' +
      (school ? '<div class="rating-layout"><aside class="rating-school-picker"><label for="rating-school-select">評価する学校</label><select id="rating-school-select">' + picker + '</select><div class="rating-categories" aria-label="評価項目">' + categories + '</div></aside>' +
      '<section class="rating-panel"><div class="rating-panel-header"><h2>' + escapeHtml(school.name) + ' · ' + criterion.label + '</h2><p>それぞれのカードから1〜5つ星を選択。星の選択はすぐに保存されます。コメントは保存ボタンを押してください。</p>' + (school.sample ? '<div class="stage-banner"><span class="stage-pill">画面サンプル</span><span>初期表示の星とコメントは操作確認用です。実際の評価や出典ではありません。ご自身の情報に置き換えてください。</span></div>' : "") + '</div><div class="rating-perspectives">' + ratingCards + '</div><p class="rating-note">客観的な評価には、学校案内・説明会などの出典をコメント欄に残せます。異なる評価があっても正解・不正解ではありません。</p></section></div>' :
      '<div class="empty-state"><strong>評価を始める学校を登録しましょう</strong><button class="button button-primary" type="button" data-action="new-school">学校を登録する</button></div>');
  }

  function renderCommutePanel(school) {
    const commute = school.commute || {};
    const routes = Array.isArray(commute.routes) ? commute.routes : [];
    let activeRoute = routes.find(function (route) { return route.id === state.detailRouteId; }) || null;
    if (!state.commuteNewRoute && !activeRoute && routes.length) {
      activeRoute = routes[0];
      state.detailRouteId = activeRoute.id;
    }

    const routeOptions = routes.map(function (route) {
      return '<option value="' + escapeHtml(route.id) + '"' + (!state.commuteNewRoute && activeRoute && route.id === activeRoute.id ? " selected" : "") + '>' + escapeHtml(route.name || "通学経路") + '</option>';
    }).join("");
    const routeControls = routes.length || state.commuteNewRoute
      ? '<div class="commute-route-picker"><div class="field"><label for="commute-route-select">通学経路</label><select id="commute-route-select">' + routeOptions + '<option value="__new__"' + (state.commuteNewRoute ? " selected" : "") + '>新しい経路を入力</option></select></div><button class="button button-secondary" type="button" data-action="commute-add-route"><span aria-hidden="true">＋</span> 経路を追加</button></div>'
      : '<div class="commute-route-picker"><p>自宅から学校までの経路を登録してください。</p><button class="button button-secondary" type="button" data-action="commute-add-route"><span aria-hidden="true">＋</span> 経路を追加</button></div>';

    let routeForm = "";
    if (state.commuteNewRoute || activeRoute) {
      const current = state.commuteNewRoute ? {} : activeRoute;
      const value = function (key, fallback) {
        return escapeHtml(current[key] == null ? fallback : current[key]);
      };
      routeForm = '<form id="commute-route-form" class="commute-editor"><div class="commute-editor-title"><div><h3>' + (state.commuteNewRoute ? "新しい経路" : escapeHtml(current.name || "通学経路")) + '</h3><p>交通・徒歩の所要時間を分単位で入力してください。</p>' + (state.commuteNewRoute ? '<p class="commute-default-note">初期値は余裕15分・週5日・年間200日です。学校の日程に合わせて変更してください。</p>' : "") + '</div>' +
        (!state.commuteNewRoute ? '<button class="button button-text commute-delete" type="button" data-action="commute-delete-route" data-id="' + escapeHtml(current.id) + '">この経路を削除</button>' : '<button class="button button-text" type="button" data-action="commute-cancel-route">キャンセル</button>') + '</div>' +
        '<div class="form-grid commute-form-grid">' +
        '<div class="field"><label for="route-name">経路名 <span class="required">*</span></label><input id="route-name" name="name" required maxlength="80" value="' + value("name", "経路 " + (routes.length + 1)) + '" placeholder="例：電車を利用"></div>' +
        '<div class="field"><label for="route-start-time">始業時間 <span class="required">*</span></label><input id="route-start-time" name="startTime" type="time" required value="' + escapeHtml(normalizeClock(school.startTime)) + '"></div>' +
        '<div class="field"><label for="route-home-station">自宅最寄り駅 <span class="required">*</span></label><input id="route-home-station" name="homeStation" required maxlength="100" value="' + value("homeStation", "") + '" placeholder="例：自宅最寄り駅"></div>' +
        '<div class="field"><label for="route-school-station">学校最寄り駅 <span class="required">*</span></label><input id="route-school-station" name="schoolStation" required maxlength="100" value="' + value("schoolStation", "") + '" placeholder="例：学校最寄り駅"></div>' +
        '<div class="field full"><label for="route-transport">利用交通機関 <span class="required">*</span></label><input id="route-transport" name="transportMode" required maxlength="120" value="' + value("transportMode", "") + '" placeholder="例：電車・市営バス"></div>' +
        '<div class="field"><label for="route-transit">電車・バスの所要時間（分） <span class="required">*</span></label><input id="route-transit" name="transitMinutes" type="number" min="0" max="1440" step="1" required value="' + value("transitMinutes", "0") + '"><p class="field-help">乗換を含む合計。時刻表の待ち時間は別途見込んでください。</p></div>' +
        '<div class="field"><label for="route-transfers">乗換回数 <span class="required">*</span></label><input id="route-transfers" name="transfers" type="number" min="0" max="20" step="1" required value="' + value("transfers", "0") + '"></div>' +
        '<div class="field"><label for="route-home-walk">自宅から駅までの徒歩（分） <span class="required">*</span></label><input id="route-home-walk" name="homeWalkMinutes" type="number" min="0" max="1440" step="1" required value="' + value("homeWalkMinutes", "0") + '"></div>' +
        '<div class="field"><label for="route-school-walk">学校最寄り駅からの徒歩（分） <span class="required">*</span></label><input id="route-school-walk" name="schoolWalkMinutes" type="number" min="0" max="1440" step="1" required value="' + value("schoolWalkMinutes", "0") + '"></div>' +
        '<div class="field"><label for="route-buffer">登校時の余裕時間（分） <span class="required">*</span></label><input id="route-buffer" name="arrivalBufferMinutes" type="number" min="0" max="180" step="1" required value="' + value("arrivalBufferMinutes", "15") + '"></div>' +
        '<div class="field"><label for="route-days-week">週の登校日数 <span class="required">*</span></label><input id="route-days-week" name="daysPerWeek" type="number" min="1" max="7" step="1" required value="' + value("daysPerWeek", "5") + '"></div>' +
        '<div class="field"><label for="route-days-year">年間登校日数 <span class="required">*</span></label><input id="route-days-year" name="schoolDaysPerYear" type="number" min="1" max="365" step="1" required value="' + value("schoolDaysPerYear", "200") + '"></div></div>' +
        '<div class="commute-form-actions"><button class="button button-primary" type="submit">' + (state.commuteNewRoute ? "経路を保存" : "経路を更新") + '</button></div></form>';
    }

    let resultMarkup = "";
    if (!state.commuteNewRoute && activeRoute) {
      const result = calculateCommute(school, activeRoute);
      if (result) {
        const timeline = [
          { label: "自宅出発", sub: "出発時刻", time: result.departure },
          { label: stationLabel(activeRoute.homeStation), sub: "自宅から徒歩 " + activeRoute.homeWalkMinutes + " 分", time: result.homeStationTime },
          { label: activeRoute.transportMode, sub: "所要 " + activeRoute.transitMinutes + " 分・乗換 " + activeRoute.transfers + " 回", time: result.schoolStationTime },
          { label: stationLabel(activeRoute.schoolStation), sub: "学校側の最寄り駅", time: result.schoolStationTime },
          { label: "学校到着目標", sub: "学校まで徒歩 " + activeRoute.schoolWalkMinutes + " 分", time: result.arrivalTarget }
        ];
        resultMarkup = '<div class="commute-overview"><div><span>始業時間</span><strong>' + escapeHtml(result.startTime) + '</strong></div><div><span>到着目標時刻</span><strong>' + escapeHtml(result.arrivalTarget) + '</strong></div><span class="commute-estimate-badge">登録時間からの概算</span></div>' +
          '<div class="timeline">' + timeline.map(function (item, index) {
            return '<div class="timeline-item"><span class="timeline-dot">' + (index + 1) + '</span><div><div class="timeline-label">' + escapeHtml(item.label) + '</div><div class="timeline-sub">' + escapeHtml(item.sub) + '</div></div><div class="timeline-time">' + escapeHtml(item.time) + '</div></div>';
          }).join("") + '</div><div class="detail-stats commute-stat-grid">' +
          '<div class="detail-stat commute-departure-stat"><span>自宅出発時刻</span><strong>' + escapeHtml(result.departure) + '</strong></div>' +
          '<div class="detail-stat"><span>片道所要時間</span><strong>' + formatDuration(result.oneWayMinutes) + '</strong></div>' +
          '<div class="detail-stat"><span>往復所要時間</span><strong>' + formatDuration(result.roundTripMinutes) + '</strong></div>' +
          '<div class="detail-stat"><span>週の通学時間（' + activeRoute.daysPerWeek + '日）</span><strong>' + formatDuration(result.weeklyMinutes) + '</strong></div>' +
          '<div class="detail-stat"><span>月平均（年間÷12）</span><strong>' + formatDuration(result.monthlyMinutes) + '</strong></div>' +
          '<div class="detail-stat"><span>年間（' + activeRoute.schoolDaysPerYear + '日）</span><strong>' + formatDuration(result.annualMinutes) + '</strong></div></div>' +
          '<p class="commute-formula">計算方法：到着目標＝始業時刻−登校余裕、出発時刻＝到着目標−（徒歩＋交通機関）。週は登校日数、月は年間登校日数÷12、年は入力した年間登校日数を使います。</p>';
      } else {
        resultMarkup = '<div class="empty-state"><strong>通学時刻を計算できません</strong>始業時間や各所要時間を確認して、経路を更新してください。</div>';
      }
    } else if (!state.commuteNewRoute && school.demo && school.demo.route) {
      const demo = school.demo;
      resultMarkup = '<div class="sample-commute"><div class="commute-overview"><div><span>始業時間</span><strong>' + escapeHtml(normalizeClock(school.startTime) || "未登録") + '</strong></div><div><span>到着時刻（サンプル）</span><strong>' + escapeHtml(demo.times[demo.times.length - 1] || "未入力") + '</strong></div><span class="commute-estimate-badge">画面サンプル</span></div><p>下記は操作確認用の架空の経路です。ご自身の経路を登録すると、始業時間から出発時刻を計算します。</p><div class="timeline">' + demo.route.map(function (label, index) {
        return '<div class="timeline-item"><span class="timeline-dot">' + (index + 1) + '</span><div><div class="timeline-label">' + escapeHtml(label) + '</div><div class="timeline-sub">確認用データ</div></div><div class="timeline-time">' + escapeHtml(demo.times[index] || "未入力") + '</div></div>';
      }).join("") + '</div><div class="detail-stats commute-stat-grid"><div class="detail-stat"><span>出発時刻（サンプル）</span><strong>' + escapeHtml(demo.departure) + '</strong></div><div class="detail-stat"><span>片道所要時間（サンプル）</span><strong>' + escapeHtml(demo.oneWay) + '</strong></div><div class="detail-stat"><span>往復所要時間（サンプル）</span><strong>' + escapeHtml(demo.roundTrip) + '</strong></div><div class="detail-stat"><span>年間通学時間（サンプル）</span><strong>' + escapeHtml(demo.annualTime) + '</strong></div></div></div>';
    } else if (!state.commuteNewRoute) {
      resultMarkup = '<div class="empty-state"><strong>通学経路はまだ登録されていません</strong>経路を追加して、通学時間の試算を始めましょう。</div>';
    }

    return routeControls + resultMarkup + routeForm +
      '<div class="stage-banner"><span class="stage-pill">概算</span><span>時刻表・運行状況は取得しません。入力した所要時間から計算した目安です。天候、待ち時間、遅延などは含まれません。</span></div>';
  }

  function renderExpensePanel(school) {
    const summary = summarizeExpenses(school);
    const scenario = getSupportScenario(summary.expenses);
    const supportAmounts = scenario && Array.isArray(scenario.estimatedSupportByYear)
      ? scenario.estimatedSupportByYear
      : [null, null, null];
    const supportComplete = [0, 1, 2].every(function (index) {
      return Number.isSafeInteger(supportAmounts[index]) && supportAmounts[index] >= 0;
    }) && summary.yearCounts.every(function (count) { return count > 0; });
    const supportedYearTotals = [0, 1, 2].map(function (index) {
      return Math.max(0, summary.yearTotals[index] - (Number.isSafeInteger(supportAmounts[index]) ? supportAmounts[index] : 0));
    });
    const supportedTotal = supportComplete
      ? supportedYearTotals.reduce(function (sum, value) { return sum + value; }, 0)
      : null;
    const showingSupport = state.costMode === "supported" && Boolean(scenario);
    const selectedCategory = expenseCategories.find(function (category) { return category.key === state.expenseCategory; }) || expenseCategories[0];
    const selectedItems = [1, 2, 3].map(function (year) { return summary.entries[selectedCategory.key + ":" + year]; });
    const categoryNote = selectedItems.find(function (item) { return item && item.note; });
    const categoryOptions = expenseCategories.map(function (category) {
      return '<option value="' + category.key + '"' + (category.key === selectedCategory.key ? " selected" : "") + '>' + category.label + '</option>';
    }).join("");
    const yearInputs = [1, 2, 3].map(function (year, index) {
      const item = selectedItems[index];
      return '<div class="field"><label for="expense-year-' + year + '">' + year + '年目の金額（円）</label><input id="expense-year-' + year + '" name="year' + year + '" type="number" min="0" max="1000000000" step="1" value="' + (item ? item.amount : "") + '" placeholder="未入力"></div>';
    }).join("");
    const rows = expenseCategories.map(function (category) {
      const amounts = [1, 2, 3].map(function (year) {
        const item = summary.entries[category.key + ":" + year];
        return item ? formatYen(item.amount) : '<span class="cost-missing">未入力</span>';
      });
      const isEntered = [1, 2, 3].some(function (year) { return Boolean(summary.entries[category.key + ":" + year]); });
      return '<tr><th scope="row">' + category.label + '</th><td>' + amounts[0] + '</td><td>' + amounts[1] + '</td><td>' + amounts[2] + '</td><td><button class="button button-text expense-edit-button" type="button" data-action="expense-edit" data-category="' + category.key + '">' + (isEntered ? "編集" : "入力") + '</button></td></tr>';
    }).join("");

    const yearTotalsMarkup = [1, 2, 3].map(function (year, index) {
      const actualKnown = summary.yearCounts[index] > 0;
      let value = actualKnown ? formatYen(summary.yearTotals[index]) : "未入力";
      if (showingSupport) {
        const support = supportAmounts[index];
        value = !actualKnown ? "費用未入力"
          : !Number.isSafeInteger(support) || support < 0 ? "補助額未入力"
          : formatYen(Math.max(0, summary.yearTotals[index] - support));
      }
      return '<div class="detail-stat"><span>' + year + '年目' + (showingSupport ? "（補助試算後）" : "（入力実費小計）") + '</span><strong>' + escapeHtml(value) + '</strong></div>';
    }).join("");
    let totalValue = summary.inputCount ? formatYen(showingSupport ? supportedTotal : summary.total) : "未入力";
    if (showingSupport && summary.inputCount && !supportComplete) totalValue = "費用と補助額を3年分入力";
    const totalLabel = showingSupport ? "3年間の補助適用後試算" : "3年間の登録済み費用";
    const hasAllYears = summary.yearCounts.every(function (count) { return count > 0; });
    const monthlyValue = summary.inputCount && hasAllYears && (!showingSupport || supportComplete)
      ? formatYen(Math.round((showingSupport ? supportedTotal : summary.total) / 36))
      : "未入力";

    const maxYearTotal = Math.max.apply(null, summary.yearTotals);
    const chartRows = [1, 2, 3].map(function (year, yearIndex) {
      const total = summary.yearTotals[yearIndex];
      const hasEntries = summary.yearCounts[yearIndex] > 0;
      const segments = expenseCategories.map(function (category, categoryIndex) {
        const item = summary.entries[category.key + ":" + year];
        if (!item || item.amount <= 0 || !total) return "";
        const width = item.amount / total * 100;
        const label = category.label + " " + formatYen(item.amount);
        return '<span class="cost-segment cost-segment-' + categoryIndex + '" style="width:' + width.toFixed(3) + '%" title="' + escapeHtml(label) + '" aria-label="' + escapeHtml(label) + '"></span>';
      }).join("");
      const width = total && maxYearTotal ? total / maxYearTotal * 100 : 0;
      const chartValue = hasEntries ? formatYen(total) : "未入力";
      return '<div class="cost-chart-row"><span class="cost-chart-year">' + year + '年</span><div class="cost-chart-track" role="img" aria-label="' + year + '年目の登録済み実費小計 ' + escapeHtml(chartValue) + '"><div class="cost-chart-stack" style="width:' + width.toFixed(3) + '%">' + segments + '</div>' + (total ? "" : '<span class="cost-chart-empty">' + (hasEntries ? "0円" : "未入力") + '</span>') + '</div><strong>' + escapeHtml(chartValue) + '</strong></div>';
    }).join("");
    const chartLegend = expenseCategories.map(function (category, index) {
      return '<span class="cost-legend-item"><i class="cost-legend-swatch cost-segment-' + index + '" aria-hidden="true"></i>' + category.label + '</span>';
    }).join("");
    const supportForm = '<details class="support-editor"' + (scenario ? " open" : "") + '><summary>補助・授業料支援の条件を登録</summary>' +
      '<p class="support-disclaimer">ここでの金額は手入力の仮定です。適用の可否や実際の負担額を確定するものではありません。</p>' +
      '<form id="support-scenario-form"><div class="form-grid support-form-grid">' +
      '<div class="field full"><label for="support-name">試算名 <span class="required">*</span></label><input id="support-name" name="name" required maxlength="100" value="' + escapeHtml(scenario && scenario.name || "補助適用後の試算") + '"></div>' +
      '<div class="field full"><label for="support-conditions">適用条件・確認事項 <span class="required">*</span></label><textarea id="support-conditions" name="conditions" required maxlength="1000" placeholder="対象条件や要確認事項">' + escapeHtml(scenario && scenario.conditions || "") + '</textarea></div>' +
      '<div class="field full"><label for="support-source">情報の出典・確認先</label><input id="support-source" name="source" maxlength="300" value="' + escapeHtml(scenario && scenario.source || "") + '" placeholder="例：自治体の制度案内（確認日も記録）"></div>' +
      '<div class="field"><label for="support-year-1">1年目の補助見込（円）</label><input id="support-year-1" name="year1" type="number" min="0" max="1000000000" step="1" value="' + supportInputValue(supportAmounts[0]) + '" placeholder="未入力"></div>' +
      '<div class="field"><label for="support-year-2">2年目の補助見込（円）</label><input id="support-year-2" name="year2" type="number" min="0" max="1000000000" step="1" value="' + supportInputValue(supportAmounts[1]) + '" placeholder="未入力"></div>' +
      '<div class="field"><label for="support-year-3">3年目の補助見込（円）</label><input id="support-year-3" name="year3" type="number" min="0" max="1000000000" step="1" value="' + supportInputValue(supportAmounts[2]) + '" placeholder="未入力"></div></div>' +
      '<div class="support-form-actions">' + (scenario ? '<button class="button button-text" type="button" data-action="support-delete">この試算を削除</button>' : "") + '<button class="button button-secondary" type="submit">条件と試算を保存</button></div></form>' +
      (scenario ? '<p class="support-status">状態：未確定の試算 · ' + escapeHtml(scenario.name) + '</p>' : "") + '</details>';

    return '<div class="cost-mode-switch" role="group" aria-label="補助適用の表示切替"><button class="cost-mode-button' + (!showingSupport ? " active" : "") + '" type="button" data-action="cost-mode" data-mode="actual" aria-pressed="' + (!showingSupport) + '">補助適用前の実費</button><button class="cost-mode-button' + (showingSupport ? " active" : "") + '" type="button" data-action="cost-mode" data-mode="supported" aria-pressed="' + showingSupport + '"' + (!scenario ? " disabled" : "") + '>補助適用後の試算</button></div>' +
      '<div class="detail-stats cost-summary-grid">' + yearTotalsMarkup +
      '<div class="detail-stat cost-total-stat"><span>' + totalLabel + (summary.inputCount && !summary.complete ? "（入力分のみ）" : "") + '</span><strong>' + escapeHtml(totalValue) + '</strong></div>' +
      '<div class="detail-stat"><span>月平均（3年入力小計÷36）</span><strong>' + escapeHtml(monthlyValue) + '</strong></div></div>' +
      '<div class="cost-coverage' + (summary.complete ? " complete" : "") + '">' +
      (summary.complete ? "33項目すべてに金額が入力されています。" : "費目×年度の入力 " + summary.inputCount + "/33 件。未入力は0円扱いせず、登録済み額の小計だけを表示します。費用がかからない場合は0円を入力してください。") + '</div>' +
      '<section class="cost-chart-section"><div class="section-heading"><div><h3>費目ごとの入力実費（補助適用前）</h3><p>棒の長さは各年度の登録済み費用小計に比例します。</p></div></div><div class="cost-chart">' + chartRows + '</div><div class="cost-chart-legend">' + chartLegend + '</div></section>' +
      '<div class="detail-cost-wrap"><table class="detail-cost-table expense-table"><thead><tr><th scope="col">費目</th><th scope="col">1年目</th><th scope="col">2年目</th><th scope="col">3年目</th><th scope="col">編集</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<form id="expense-category-form" class="expense-editor"><div class="expense-editor-heading"><div><h3>費用を入力</h3><p>年ごとに金額を入力。未入力と0円は区別されます。</p></div></div><div class="form-grid expense-form-grid">' +
      '<div class="field full"><label for="expense-category-select">費目</label><select id="expense-category-select" name="category">' + categoryOptions + '</select></div>' + yearInputs +
      '<div class="field full"><label for="expense-note">メモ（任意）</label><textarea id="expense-note" name="note" maxlength="500" placeholder="見積もりの出典・支払時期など">' + escapeHtml(categoryNote && categoryNote.note || "") + '</textarea></div></div>' +
      '<div class="expense-form-actions">' + (selectedItems.some(Boolean) ? '<button class="button button-text expense-delete-button" type="button" data-action="expense-delete-category" data-category="' + selectedCategory.key + '">この費目の入力を削除</button>' : "") + '<button class="button button-primary" type="submit">費目を保存</button></div></form>' +
      supportForm +
      '<div class="stage-banner"><span class="stage-pill">費用の試算</span><span><strong>登録済みの実費と補助適用後の試算を分けて表示します。</strong>補助制度の条件・金額はご自身で確認してください。アプリが適用可否を確定することはありません。</span></div>';
  }

  function supportInputValue(value) {
    return Number.isSafeInteger(value) && value >= 0 ? String(value) : "";
  }

  function renderClubPanel(school) {
    const activities = getClubActivities(school);
    let active = activities.find(function (activity) { return activity.id === state.clubActivityId; }) || null;
    if (!state.clubNewActivity && !active && activities.length) {
      active = activities[0];
      state.clubActivityId = active.id;
    }
    const options = activities.map(function (activity) {
      return '<option value="' + escapeHtml(activity.id) + '"' + (!state.clubNewActivity && active && activity.id === active.id ? " selected" : "") + '>' + escapeHtml(activity.name) + '</option>';
    }).join("");
    const controls = '<div class="record-picker"><div class="field"><label for="club-activity-select">部活動</label><select id="club-activity-select">' + options +
      (state.clubNewActivity ? '<option value="__new__" selected>新しい部活動</option>' : '<option value="__new__">新しい部活動</option>') + '</select></div>' +
      '<button class="button button-secondary" type="button" data-action="club-add">部活動を追加</button></div>';
    if (!active && !state.clubNewActivity) {
      return controls + '<div class="empty-state club-empty-state"><strong>部活動の情報はまだありません</strong>希望する部活動や活動条件を登録すると、学校間で比較できます。</div>' +
        '<div class="stage-banner"><span class="stage-pill">費用の扱い</span><span>年間費用はここでの参考記録です。3年間総費用に含める場合は、費用タブの「部活動費」「遠征費」に年度別で入力してください。</span></div>';
    }
    const value = function (key, fallback) {
      return escapeHtml(active && active[key] != null ? active[key] : fallback);
    };
    const editor = '<form id="club-activity-form" class="record-editor"><div class="record-editor-heading"><div><h3>' + (state.clubNewActivity ? "部活動を登録" : escapeHtml(active.name)) + '</h3><p>部活動ごとに保存できます。未確認の項目は空欄のままで構いません。</p></div>' +
      (state.clubNewActivity ? '<button class="button button-text" type="button" data-action="club-cancel">キャンセル</button>' : '<button class="button button-text record-delete-button" type="button" data-action="club-delete" data-id="' + escapeHtml(active.id) + '">この部活動を削除</button>') + '</div>' +
      '<div class="form-grid record-form-grid"><div class="field full"><label for="club-name">部活動名 <span class="required">*</span></label><input id="club-name" name="name" required maxlength="100" value="' + value("name", "") + '" placeholder="例：野球部"></div>' +
      '<div class="field full"><label class="checkbox-field"><input name="desired" type="checkbox"' + (active && active.desired ? " checked" : "") + '>希望する部活動として重視する</label></div>' +
      '<div class="field"><label for="club-days">活動日数（週）</label><input id="club-days" name="daysPerWeek" type="number" min="0" max="7" step="1" value="' + value("daysPerWeek", "") + '" placeholder="未入力"></div>' +
      '<div class="field"><label for="club-minutes">1日の活動時間（分）</label><input id="club-minutes" name="minutesPerDay" type="number" min="0" max="1440" step="1" value="' + value("minutesPerDay", "") + '" placeholder="未入力"></div>' +
      '<div class="field full"><label for="club-environment">練習環境</label><textarea id="club-environment" name="environment" maxlength="500" placeholder="活動場所、練習内容など">' + value("environment", "") + '</textarea></div>' +
      '<div class="field full"><label for="club-facility">施設・設備</label><textarea id="club-facility" name="facility" maxlength="500" placeholder="グラウンド、体育館、器具など">' + value("facility", "") + '</textarea></div>' +
      '<div class="field full"><label for="club-coaching">指導体制</label><textarea id="club-coaching" name="coaching" maxlength="500" placeholder="顧問、外部指導者、指導方針など">' + value("coaching", "") + '</textarea></div>' +
      '<div class="field full"><label for="club-results">大会実績</label><textarea id="club-results" name="results" maxlength="500" placeholder="年度と出典が分かる場合は一緒に記録">' + value("results", "") + '</textarea></div>' +
      '<div class="field"><label for="club-trips">年間遠征回数</label><input id="club-trips" name="tripsPerYear" type="number" min="0" max="365" step="1" value="' + value("tripsPerYear", "") + '" placeholder="未入力"></div>' +
      '<div class="field"><label for="club-cost">年間部活動費の目安（円）</label><input id="club-cost" name="annualCost" type="number" min="0" max="1000000000" step="1" value="' + supportInputValue(active && active.annualCost) + '" placeholder="未入力"></div></div>' +
      '<div class="record-form-actions"><button class="button button-primary" type="submit">' + (state.clubNewActivity ? "部活動を保存" : "変更を保存") + '</button></div></form>' +
      '<div class="stage-banner"><span class="stage-pill">費用の扱い</span><span>年間費用は部活動情報として保存します。3年間総費用に含める場合は、費用タブの「部活動費」「遠征費」に年度別で入力してください。</span></div>';
    return controls + editor;
  }

  function renderPathwayPanel(school) {
    const records = getPathwayRecords(school).slice().sort(function (a, b) { return Number(b.year) - Number(a.year); });
    let active = records.find(function (record) { return record.id === state.pathwayRecordId; }) || null;
    if (!state.pathwayNewRecord && !active && records.length) {
      active = records[0];
      state.pathwayRecordId = active.id;
    }
    const options = records.map(function (record) {
      return '<option value="' + escapeHtml(record.id) + '"' + (!state.pathwayNewRecord && active && record.id === active.id ? " selected" : "") + '>' + escapeHtml(String(record.year) + "年度 · " + (record.source || "出典未登録")) + '</option>';
    }).join("");
    const controls = '<div class="record-picker"><div class="field"><label for="pathway-record-select">進路実績の記録</label><select id="pathway-record-select">' + options +
      (state.pathwayNewRecord ? '<option value="__new__" selected>新しい年度の記録</option>' : '<option value="__new__">新しい年度の記録</option>') + '</select></div>' +
      '<button class="button button-secondary" type="button" data-action="pathway-add">年度を追加</button></div>';
    if (!active && !state.pathwayNewRecord) {
      return controls + '<div class="empty-state club-empty-state"><strong>進路実績はまだ登録されていません</strong>年度と出典を添えて記録すると、情報の新しさを比較できます。</div>';
    }
    const value = function (key, fallback) {
      return escapeHtml(active && active[key] != null ? active[key] : fallback);
    };
    const fitOptions = '<option value="">未評価</option>' + [1, 2, 3, 4, 5].map(function (score) {
      return '<option value="' + score + '"' + (active && Number(active.fitStars) === score ? " selected" : "") + '>' + score + ' / 5</option>';
    }).join("");
    const recordFields = [
      { key: "universityOverall", label: "大学進学実績（合計など）", placeholder: "人数・割合など" },
      { key: "nationalUniversity", label: "国公立大学進学", placeholder: "人数・割合など" },
      { key: "privateUniversity", label: "私立大学進学", placeholder: "人数・割合など" },
      { key: "designatedRecommendation", label: "指定校推薦", placeholder: "枠数・進学者数など" },
      { key: "holisticSelection", label: "総合型選抜", placeholder: "進学者数など" },
      { key: "employment", label: "就職実績", placeholder: "人数・主な業種など" },
      { key: "other", label: "その他の進路", placeholder: "専門学校・留学など" }
    ].map(function (field) {
      return '<div class="field"><label for="pathway-' + field.key + '">' + field.label + '</label><input id="pathway-' + field.key + '" name="' + field.key + '" maxlength="200" value="' + value(field.key, "") + '" placeholder="' + field.placeholder + '"></div>';
    }).join("");
    const editor = '<form id="pathway-record-form" class="record-editor"><div class="record-editor-heading"><div><h3>' + (state.pathwayNewRecord ? "進路実績を登録" : escapeHtml(String(active.year) + "年度の進路実績")) + '</h3><p>年度や出典の異なる情報は、別々の記録として残します。</p></div>' +
      (state.pathwayNewRecord ? '<button class="button button-text" type="button" data-action="pathway-cancel">キャンセル</button>' : '<button class="button button-text record-delete-button" type="button" data-action="pathway-delete" data-id="' + escapeHtml(active.id) + '">この年度を削除</button>') + '</div>' +
      '<div class="form-grid record-form-grid"><div class="field"><label for="pathway-year">年度 <span class="required">*</span></label><input id="pathway-year" name="year" type="number" min="1900" max="2100" step="1" required value="' + value("year", String(new Date().getFullYear())) + '"></div>' +
      '<div class="field"><label for="pathway-source">出典 <span class="required">*</span></label><input id="pathway-source" name="source" required maxlength="300" value="' + value("source", "") + '" placeholder="例：学校公式資料、説明会資料"></div>' +
      recordFields +
      '<div class="field"><label for="pathway-fit">希望する進路との適合度</label><select id="pathway-fit" name="fitStars">' + fitOptions + '</select></div>' +
      '<div class="field full"><label for="pathway-fit-comment">適合度の根拠・メモ</label><textarea id="pathway-fit-comment" name="fitComment" maxlength="700" placeholder="本人が希望する進路とのつながり">' + value("fitComment", "") + '</textarea></div></div>' +
      '<div class="record-form-actions"><button class="button button-primary" type="submit">' + (state.pathwayNewRecord ? "進路実績を保存" : "変更を保存") + '</button></div></form>';
    return controls + editor;
  }

  function renderDetail() {
    const school = schoolById(state.detailSchoolId);
    if (!school) { closeDetail(); return; }
    const tabs = detailTabs.map(function (tab) {
      return '<button class="detail-tab' + (state.detailTab === tab.key ? " active" : "") + '" type="button" data-action="detail-tab" data-key="' + tab.key + '">' + tab.label + '</button>';
    }).join("");
    let content = "";
    if (state.detailTab === "basic") {
      const fields = [
        ["所在地", school.address], ["公立・私立", school.sector], ["学科・コース", school.course],
        ["偏差値", school.deviation == null ? "" : school.deviation], ["内申点の目安", school.internalScore],
        ["入試方式", school.examMethod], ["始業時間", school.startTime], ["学校公式サイト", school.officialUrl],
        ["説明会メモ", school.briefingNotes], ["その他メモ", school.memo]
      ].map(function (field) {
        const fieldValue = field[0] === "始業時間" ? normalizeClock(field[1]) : field[1];
        const officialUrl = typeof field[1] === "string" ? field[1].trim() : "";
        const value = field[0] === "学校公式サイト" && isSafeOfficialUrl(officialUrl)
          ? '<a href="' + escapeHtml(officialUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(officialUrl) + "</a>"
          : escapeHtml(fieldValue || "未登録");
        return '<div class="detail-field"><span>' + field[0] + '</span><strong>' + value + '</strong></div>';
      }).join("");
      content = '<div class="detail-fields">' + fields + '</div>' + (school.sample ? '<div class="stage-banner"><span class="stage-pill">画面サンプル</span><span>初回表示の確認用データです。実在校の情報ではありません。編集して実際の候補校情報に置き換えるか、不要なサンプル校を削除してください。</span></div>' : "");
    } else if (state.detailTab === "commute") {
      content = renderCommutePanel(school);
    } else if (state.detailTab === "cost") {
      content = renderExpensePanel(school);
    } else if (state.detailTab === "club") {
      content = renderClubPanel(school);
    } else if (state.detailTab === "pathway") {
      content = renderPathwayPanel(school);
    } else {
      content = '<div class="detail-fields"><div class="detail-field"><span>学校説明会のメモ</span><strong>' + escapeHtml(school.briefingNotes || "メモはまだありません。基本情報の編集から記録できます。") + '</strong></div><div class="detail-field"><span>自由メモ</span><strong>' + escapeHtml(school.memo || "メモはまだありません。基本情報の編集から記録できます。") + '</strong></div></div>';
    }
    overlay.innerHTML = '<div class="modal-backdrop" data-action="close-detail-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="detail-heading"><div class="modal-header"><div><p class="eyebrow">SCHOOL PROFILE</p><h2 id="detail-heading">' + escapeHtml(school.name) + '</h2><p>' + escapeHtml(school.sector || "種別未登録") + ' · ' + escapeHtml(school.course || "コース未登録") + '</p></div><button class="modal-close" type="button" data-action="close-detail" aria-label="閉じる">×</button></div><div class="detail-tabs" role="tablist">' + tabs + '</div><div class="detail-card">' + content + '</div>' +
      (state.detailTab === "basic" || state.detailTab === "notes" ? '<div class="modal-actions"><button class="button button-secondary" type="button" data-action="edit" data-id="' + escapeHtml(school.id) + '">基本情報を編集</button><button class="button button-primary" type="button" data-action="close-detail">閉じる</button></div>' : '<div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-detail">閉じる</button></div>') + '</section></div>';
    const backdrop = overlay.querySelector(".modal-backdrop");
    backdrop.addEventListener("click", function (event) { if (event.target === backdrop) closeDetail(); });
    const commuteForm = overlay.querySelector("#commute-route-form");
    if (commuteForm) commuteForm.addEventListener("submit", saveCommuteRoute);
    const expenseForm = overlay.querySelector("#expense-category-form");
    if (expenseForm) expenseForm.addEventListener("submit", saveExpenseCategory);
    const supportForm = overlay.querySelector("#support-scenario-form");
    if (supportForm) supportForm.addEventListener("submit", saveSupportScenario);
    const clubForm = overlay.querySelector("#club-activity-form");
    if (clubForm) clubForm.addEventListener("submit", saveClubActivity);
    const pathwayForm = overlay.querySelector("#pathway-record-form");
    if (pathwayForm) pathwayForm.addEventListener("submit", savePathwayRecord);
  }

  function closeDetail() {
    state.detailSchoolId = "";
    state.detailRouteId = "";
    state.commuteNewRoute = false;
    overlay.innerHTML = "";
  }

  function openSchoolForm(school) {
    const editing = Boolean(school);
    state.modal = { type: editing ? "edit" : "new", id: school && school.id };
    const value = function (key) {
      const current = school && school[key] != null ? school[key] : "";
      return escapeHtml(key === "startTime" ? normalizeClock(current) : current);
    };
    overlay.innerHTML = '<div class="modal-backdrop" data-action="close-form-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="school-form-title"><div class="modal-header"><div><p class="eyebrow">' + (editing ? "EDIT SCHOOL" : "ADD A SCHOOL") + '</p><h2 id="school-form-title">' + (editing ? "学校情報を編集" : "学校を登録") + '</h2><p>わかるところからで大丈夫です。後からいつでも更新できます。</p></div><button class="modal-close" type="button" data-action="close-form" aria-label="閉じる">×</button></div>' +
      '<form id="school-form"><div class="form-grid"><div class="field full"><label for="school-name">学校名 <span class="required">*</span></label><input id="school-name" name="name" required maxlength="100" autocomplete="organization" value="' + value("name") + '" placeholder="例：〇〇高等学校"></div>' +
      '<div class="field full"><label for="school-address">所在地</label><input id="school-address" name="address" maxlength="160" value="' + value("address") + '" placeholder="例：神奈川県〇〇市"></div>' +
      '<div class="field"><label for="school-sector">公立・私立</label><select id="school-sector" name="sector"><option value="">選択してください</option><option' + selected(school, "sector", "公立") + '>公立</option><option' + selected(school, "sector", "私立") + '>私立</option><option' + selected(school, "sector", "国立") + '>国立</option></select></div>' +
      '<div class="field"><label for="school-course">学科・コース</label><input id="school-course" name="course" maxlength="120" value="' + value("course") + '" placeholder="例：普通科・特進コース"></div>' +
      '<div class="field"><label for="school-deviation">偏差値</label><input id="school-deviation" name="deviation" type="number" min="1" max="100" step="1" value="' + value("deviation") + '" placeholder="未入力でも可"></div>' +
      '<div class="field"><label for="school-internal">内申点の目安</label><input id="school-internal" name="internalScore" maxlength="80" value="' + value("internalScore") + '" placeholder="例：目安 36 / 45"></div>' +
      '<div class="field full"><label for="school-exam">入試方式</label><input id="school-exam" name="examMethod" maxlength="160" value="' + value("examMethod") + '" placeholder="例：一般選抜・特色検査"></div>' +
      '<div class="field"><label for="school-start">始業時間</label><input id="school-start" name="startTime" type="time" value="' + value("startTime") + '"></div>' +
      '<div class="field"><label for="school-url">学校公式サイト</label><input id="school-url" name="officialUrl" type="url" maxlength="300" value="' + value("officialUrl") + '" placeholder="https://..."></div>' +
      '<div class="field full"><label for="school-briefing">学校説明会のメモ</label><textarea id="school-briefing" name="briefingNotes" maxlength="1000" placeholder="聞いておきたいこと、気づいたこと">' + value("briefingNotes") + '</textarea></div>' +
      '<div class="field full"><label for="school-memo">その他のメモ</label><textarea id="school-memo" name="memo" maxlength="2000" placeholder="気になる点を自由にメモ">' + value("memo") + '</textarea></div></div>' +
      '<div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-form">キャンセル</button><button class="button button-primary" type="submit">' + (editing ? "変更を保存" : "学校を登録") + '</button></div></form></section></div>';
    const backdrop = overlay.querySelector(".modal-backdrop");
    backdrop.addEventListener("click", function (event) { if (event.target === backdrop) closeForm(); });
    overlay.querySelector("#school-form").addEventListener("submit", saveSchoolForm);
    overlay.querySelector("#school-name").focus();
  }

  function selected(school, field, option) {
    return school && school[field] === option ? " selected" : "";
  }

  async function saveSchoolForm(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const existing = state.modal && state.modal.id ? schoolById(state.modal.id) : null;
    const data = Object.assign({}, existing || {}, {
      id: existing ? existing.id : makeId(),
      name: String(formData.get("name") || "").trim(),
      address: String(formData.get("address") || "").trim(),
      sector: String(formData.get("sector") || ""),
      course: String(formData.get("course") || "").trim(),
      deviation: formData.get("deviation") === "" ? null : Number(formData.get("deviation")),
      internalScore: String(formData.get("internalScore") || "").trim(),
      examMethod: String(formData.get("examMethod") || "").trim(),
      startTime: String(formData.get("startTime") || ""),
      officialUrl: String(formData.get("officialUrl") || "").trim(),
      briefingNotes: String(formData.get("briefingNotes") || "").trim(),
      memo: String(formData.get("memo") || "").trim(),
      isFavorite: existing ? Boolean(existing.isFavorite) : false,
      ratings: existing && existing.ratings ? existing.ratings : {},
      demo: existing && existing.demo ? existing.demo : null
    });
    if (!data.name) {
      overlay.querySelector("#school-name").focus();
      return;
    }
    if (data.officialUrl && !isSafeOfficialUrl(data.officialUrl)) {
      notify("公式サイトURLは http:// または https:// から入力してください。", true);
      overlay.querySelector("#school-url").focus();
      return;
    }
    try {
      await transaction("readwrite", function (store) { return store.put(data); });
      state.modal = null;
      closeDetail();
      if (!existing && state.compareIds.size < 3) state.compareIds.add(data.id);
      await refreshSchools();
      notify(existing ? "学校情報を更新しました。" : "学校を登録しました。");
    } catch (error) {
      console.error("Unable to save school:", error);
      notify("学校情報を保存できませんでした。 " + (error.message || ""), true);
    }
  }

  async function saveCommuteRoute(event) {
    event.preventDefault();
    const school = schoolById(state.detailSchoolId);
    if (!school) return;
    const formData = new FormData(event.currentTarget);
    const value = function (key) { return Number(formData.get(key)); };
    const route = {
      id: state.commuteNewRoute ? makeId() : state.detailRouteId,
      name: String(formData.get("name") || "").trim(),
      homeStation: String(formData.get("homeStation") || "").trim(),
      schoolStation: String(formData.get("schoolStation") || "").trim(),
      transportMode: String(formData.get("transportMode") || "").trim(),
      transitMinutes: value("transitMinutes"),
      homeWalkMinutes: value("homeWalkMinutes"),
      schoolWalkMinutes: value("schoolWalkMinutes"),
      transfers: value("transfers"),
      arrivalBufferMinutes: value("arrivalBufferMinutes"),
      daysPerWeek: value("daysPerWeek"),
      schoolDaysPerYear: value("schoolDaysPerYear")
    };
    const numericalValues = [
      route.transitMinutes, route.homeWalkMinutes, route.schoolWalkMinutes, route.transfers,
      route.arrivalBufferMinutes, route.daysPerWeek, route.schoolDaysPerYear
    ];
    if (!route.name || !route.homeStation || !route.schoolStation || !route.transportMode ||
      !formData.get("startTime") || !numericalValues.every(Number.isInteger) ||
      numericalValues.some(function (number) { return number < 0; }) ||
      route.transitMinutes > 1440 || route.homeWalkMinutes > 1440 || route.schoolWalkMinutes > 1440 ||
      route.daysPerWeek < 1 || route.daysPerWeek > 7 ||
      route.schoolDaysPerYear < 1 || route.schoolDaysPerYear > 365 ||
      route.arrivalBufferMinutes > 180 || route.transfers > 20) {
      notify("経路名、駅名、時間、登校日数を確認してください。", true);
      return;
    }

    const commute = Object.assign({}, school.commute || {});
    const routes = Array.isArray(commute.routes) ? commute.routes.slice() : [];
    if (state.commuteNewRoute) routes.push(route);
    else {
      const index = routes.findIndex(function (item) { return item.id === state.detailRouteId; });
      if (index < 0) {
        notify("選択した通学経路が見つかりません。画面を更新してください。", true);
        return;
      }
      routes[index] = route;
    }
    const updated = Object.assign({}, school, {
      startTime: String(formData.get("startTime")),
      commute: Object.assign(commute, { routes: routes })
    });
    try {
      await transaction("readwrite", function (store) { return store.put(updated); });
      state.commuteNewRoute = false;
      state.detailRouteId = route.id;
      await refreshSchools();
      renderDetail();
      notify("通学経路を保存しました。");
    } catch (error) {
      console.error("Unable to save commute route:", error);
      notify("通学経路を保存できませんでした。 " + (error.message || ""), true);
    }
  }

  async function deleteCommuteRoute(id) {
    const school = schoolById(state.detailSchoolId);
    if (!school || !window.confirm("この通学経路を削除しますか？")) return;
    const routes = (school.commute && Array.isArray(school.commute.routes) ? school.commute.routes : [])
      .filter(function (route) { return route.id !== id; });
    const updated = Object.assign({}, school, {
      commute: Object.assign({}, school.commute || {}, { routes: routes })
    });
    try {
      await transaction("readwrite", function (store) { return store.put(updated); });
      state.detailRouteId = "";
      state.commuteNewRoute = false;
      await refreshSchools();
      renderDetail();
      notify("通学経路を削除しました。");
    } catch (error) {
      console.error("Unable to delete commute route:", error);
      notify("通学経路を削除できませんでした。 " + (error.message || ""), true);
    }
  }

  async function saveExpenseCategory(event) {
    event.preventDefault();
    const school = schoolById(state.detailSchoolId);
    if (!school) return;
    const formData = new FormData(event.currentTarget);
    const category = String(formData.get("category") || "");
    if (!expenseCategories.some(function (item) { return item.key === category; })) {
      notify("費目を選択してください。", true);
      return;
    }
    const amounts = [1, 2, 3].map(function (year) {
      const raw = String(formData.get("year" + year) || "").trim();
      if (!raw) return null;
      const amount = Number(raw);
      return Number.isSafeInteger(amount) && amount >= 0 && amount <= 1000000000 ? amount : NaN;
    });
    if (amounts.some(function (amount) { return Number.isNaN(amount); })) {
      notify("金額は0円以上10億円以下の整数で入力してください。", true);
      return;
    }
    if (!amounts.some(function (amount) { return amount !== null; })) {
      notify("少なくとも1つの年度に金額を入力してください。削除する場合は削除ボタンを使ってください。", true);
      return;
    }
    const expenses = Object.assign({}, school.expenses || {});
    const items = (Array.isArray(expenses.items) ? expenses.items : []).filter(function (item) {
      return item.category !== category;
    });
    const note = String(formData.get("note") || "").trim();
    amounts.forEach(function (amount, index) {
      if (amount !== null) items.push({ category: category, year: index + 1, amount: amount, note: note });
    });
    expenses.items = items;
    try {
      await transaction("readwrite", function (store) { return store.put(Object.assign({}, school, { expenses: expenses })); });
      await refreshSchools();
      renderDetail();
      notify("費用を保存しました。");
    } catch (error) {
      console.error("Unable to save school expenses:", error);
      notify("費用を保存できませんでした。 " + (error.message || ""), true);
    }
  }

  async function deleteExpenseCategory(category) {
    const school = schoolById(state.detailSchoolId);
    const label = expenseCategories.find(function (item) { return item.key === category; });
    if (!school || !label || !window.confirm("「" + label.label + "」の1〜3年目の入力をすべて削除しますか？")) return;
    const expenses = Object.assign({}, school.expenses || {});
    expenses.items = (Array.isArray(expenses.items) ? expenses.items : []).filter(function (item) {
      return item.category !== category;
    });
    try {
      await transaction("readwrite", function (store) { return store.put(Object.assign({}, school, { expenses: expenses })); });
      await refreshSchools();
      renderDetail();
      notify("費目の入力を削除しました。");
    } catch (error) {
      console.error("Unable to delete school expenses:", error);
      notify("費用を削除できませんでした。 " + (error.message || ""), true);
    }
  }

  async function saveSupportScenario(event) {
    event.preventDefault();
    const school = schoolById(state.detailSchoolId);
    if (!school) return;
    const formData = new FormData(event.currentTarget);
    const values = [1, 2, 3].map(function (year) {
      const raw = String(formData.get("year" + year) || "").trim();
      if (!raw) return null;
      const amount = Number(raw);
      return Number.isSafeInteger(amount) && amount >= 0 && amount <= 1000000000 ? amount : NaN;
    });
    if (values.some(function (amount) { return Number.isNaN(amount); })) {
      notify("補助見込額は0円以上10億円以下の整数で入力してください。", true);
      return;
    }
    const existingExpenses = school.expenses || {};
    const previous = getSupportScenario(existingExpenses);
    const scenario = {
      id: previous && previous.id || makeId(),
      name: String(formData.get("name") || "").trim(),
      conditions: String(formData.get("conditions") || "").trim(),
      source: String(formData.get("source") || "").trim(),
      estimatedSupportByYear: values,
      confirmed: false
    };
    if (!scenario.name || !scenario.conditions) {
      notify("試算名と適用条件・確認事項を入力してください。", true);
      return;
    }
    const expenses = Object.assign({}, existingExpenses, {
      supportScenarios: [scenario]
    });
    try {
      await transaction("readwrite", function (store) { return store.put(Object.assign({}, school, { expenses: expenses })); });
      state.costMode = "supported";
      await refreshSchools();
      renderDetail();
      notify("補助適用後の試算を保存しました。金額は未確定の見込額です。");
    } catch (error) {
      console.error("Unable to save support scenario:", error);
      notify("補助適用後の試算を保存できませんでした。 " + (error.message || ""), true);
    }
  }

  async function deleteSupportScenario() {
    const school = schoolById(state.detailSchoolId);
    const expenses = school && school.expenses;
    if (!school || !getSupportScenario(expenses) || !window.confirm("登録した補助条件と見込額を削除しますか？")) return;
    const updatedExpenses = Object.assign({}, expenses, { supportScenarios: [] });
    try {
      await transaction("readwrite", function (store) { return store.put(Object.assign({}, school, { expenses: updatedExpenses })); });
      state.costMode = "actual";
      await refreshSchools();
      renderDetail();
      notify("補助試算を削除しました。");
    } catch (error) {
      console.error("Unable to delete support scenario:", error);
      notify("補助試算を削除できませんでした。 " + (error.message || ""), true);
    }
  }

  function optionalInteger(formData, name, maximum) {
    const raw = String(formData.get(name) || "").trim();
    if (!raw) return null;
    const value = Number(raw);
    return Number.isSafeInteger(value) && value >= 0 && value <= maximum ? value : NaN;
  }

  async function saveClubActivity(event) {
    event.preventDefault();
    const school = schoolById(state.detailSchoolId);
    if (!school) return;
    const formData = new FormData(event.currentTarget);
    const daysPerWeek = optionalInteger(formData, "daysPerWeek", 7);
    const minutesPerDay = optionalInteger(formData, "minutesPerDay", 1440);
    const tripsPerYear = optionalInteger(formData, "tripsPerYear", 365);
    const annualCost = optionalInteger(formData, "annualCost", 1000000000);
    if ([daysPerWeek, minutesPerDay, tripsPerYear, annualCost].some(function (value) { return Number.isNaN(value); })) {
      notify("活動日数、時間、遠征回数、費用は上限内の整数で入力してください。", true);
      return;
    }
    const activities = getClubActivities(school).slice();
    const existingIndex = state.clubNewActivity ? -1 : activities.findIndex(function (activity) { return activity.id === state.clubActivityId; });
    if (!state.clubNewActivity && existingIndex < 0) {
      notify("選択した部活動が見つかりません。画面を更新してください。", true);
      return;
    }
    const activity = {
      id: state.clubNewActivity ? makeId() : state.clubActivityId,
      name: String(formData.get("name") || "").trim(),
      desired: formData.has("desired"),
      daysPerWeek: daysPerWeek,
      minutesPerDay: minutesPerDay,
      environment: String(formData.get("environment") || "").trim(),
      facility: String(formData.get("facility") || "").trim(),
      coaching: String(formData.get("coaching") || "").trim(),
      results: String(formData.get("results") || "").trim(),
      tripsPerYear: tripsPerYear,
      annualCost: annualCost
    };
    if (!activity.name) {
      notify("部活動名を入力してください。", true);
      return;
    }
    if (state.clubNewActivity) activities.push(activity);
    else activities[existingIndex] = activity;
    const updated = Object.assign({}, school, {
      club: Object.assign({}, school.club || {}, { activities: activities })
    });
    try {
      await transaction("readwrite", function (store) { return store.put(updated); });
      state.clubActivityId = activity.id;
      state.clubNewActivity = false;
      await refreshSchools();
      renderDetail();
      notify("部活動情報を保存しました。");
    } catch (error) {
      console.error("Unable to save club activity:", error);
      notify("部活動情報を保存できませんでした。 " + (error.message || ""), true);
    }
  }

  async function deleteClubActivity(id) {
    const school = schoolById(state.detailSchoolId);
    const activity = getClubActivities(school).find(function (entry) { return entry.id === id; });
    if (!school || !activity || !window.confirm("「" + activity.name + "」の情報を削除しますか？")) return;
    const activities = getClubActivities(school).filter(function (entry) { return entry.id !== id; });
    const updated = Object.assign({}, school, {
      club: Object.assign({}, school.club || {}, { activities: activities })
    });
    try {
      await transaction("readwrite", function (store) { return store.put(updated); });
      state.clubActivityId = activities[0] ? activities[0].id : "";
      state.clubNewActivity = false;
      await refreshSchools();
      renderDetail();
      notify("部活動情報を削除しました。");
    } catch (error) {
      console.error("Unable to delete club activity:", error);
      notify("部活動情報を削除できませんでした。 " + (error.message || ""), true);
    }
  }

  async function savePathwayRecord(event) {
    event.preventDefault();
    const school = schoolById(state.detailSchoolId);
    if (!school) return;
    const formData = new FormData(event.currentTarget);
    const year = Number(formData.get("year"));
    const fitRaw = String(formData.get("fitStars") || "");
    const fitStars = fitRaw ? Number(fitRaw) : null;
    if (!Number.isInteger(year) || year < 1900 || year > 2100 ||
      (fitStars !== null && (!Number.isInteger(fitStars) || fitStars < 1 || fitStars > 5))) {
      notify("年度と希望進路との適合度を確認してください。", true);
      return;
    }
    const records = getPathwayRecords(school).slice();
    const existingIndex = state.pathwayNewRecord ? -1 : records.findIndex(function (record) { return record.id === state.pathwayRecordId; });
    if (!state.pathwayNewRecord && existingIndex < 0) {
      notify("選択した進路実績が見つかりません。画面を更新してください。", true);
      return;
    }
    const record = {
      id: state.pathwayNewRecord ? makeId() : state.pathwayRecordId,
      year: year,
      source: String(formData.get("source") || "").trim(),
      universityOverall: String(formData.get("universityOverall") || "").trim(),
      nationalUniversity: String(formData.get("nationalUniversity") || "").trim(),
      privateUniversity: String(formData.get("privateUniversity") || "").trim(),
      designatedRecommendation: String(formData.get("designatedRecommendation") || "").trim(),
      holisticSelection: String(formData.get("holisticSelection") || "").trim(),
      employment: String(formData.get("employment") || "").trim(),
      other: String(formData.get("other") || "").trim(),
      fitStars: fitStars,
      fitComment: String(formData.get("fitComment") || "").trim()
    };
    if (!record.source) {
      notify("出典を入力してください。", true);
      return;
    }
    if (state.pathwayNewRecord) records.push(record);
    else records[existingIndex] = record;
    const updated = Object.assign({}, school, {
      pathway: Object.assign({}, school.pathway || {}, { records: records })
    });
    try {
      await transaction("readwrite", function (store) { return store.put(updated); });
      state.pathwayRecordId = record.id;
      state.pathwayNewRecord = false;
      await refreshSchools();
      renderDetail();
      notify("進路実績を保存しました。");
    } catch (error) {
      console.error("Unable to save pathway record:", error);
      notify("進路実績を保存できませんでした。 " + (error.message || ""), true);
    }
  }

  async function deletePathwayRecord(id) {
    const school = schoolById(state.detailSchoolId);
    const record = getPathwayRecords(school).find(function (entry) { return entry.id === id; });
    if (!school || !record || !window.confirm(record.year + "年度の進路実績を削除しますか？")) return;
    const records = getPathwayRecords(school).filter(function (entry) { return entry.id !== id; });
    const updated = Object.assign({}, school, {
      pathway: Object.assign({}, school.pathway || {}, { records: records })
    });
    try {
      await transaction("readwrite", function (store) { return store.put(updated); });
      state.pathwayRecordId = records[0] ? records[0].id : "";
      state.pathwayNewRecord = false;
      await refreshSchools();
      renderDetail();
      notify("進路実績を削除しました。");
    } catch (error) {
      console.error("Unable to delete pathway record:", error);
      notify("進路実績を削除できませんでした。 " + (error.message || ""), true);
    }
  }

  async function updatePreferenceWeight(perspective, dimension, weight) {
    const allowedPerspective = perspective === "self" || perspective === "guardian";
    const allowedDimension = preferenceDimensions.some(function (item) { return item.key === dimension; });
    if (!allowedPerspective || !allowedDimension || !Number.isInteger(weight) || weight < 0 || weight > 5) return;
    const previous = state.preferences.weights[perspective][dimension];
    state.preferences.weights[perspective][dimension] = weight;
    renderCompare();
    try {
      await persistPreferences();
    } catch (error) {
      state.preferences.weights[perspective][dimension] = previous;
      renderCompare();
      console.error("Unable to save preference weights:", error);
      notify("重み付け設定を保存できませんでした。 " + (error.message || ""), true);
    }
  }

  function closeForm() {
    state.modal = null;
    overlay.innerHTML = "";
  }

  async function setFavorite(id) {
    const school = schoolById(id);
    if (!school) return;
    const updated = Object.assign({}, school, { isFavorite: !school.isFavorite });
    try {
      await transaction("readwrite", function (store) { return store.put(updated); });
      await refreshSchools();
      notify(updated.isFavorite ? "お気に入りに追加しました。" : "お気に入りを解除しました。");
    } catch (error) {
      console.error("Unable to update favorite:", error);
      notify("お気に入りを保存できませんでした。 " + (error.message || ""), true);
    }
  }

  async function deleteSchool(id) {
    const school = schoolById(id);
    if (!school) return;
    const confirmed = window.confirm("「" + school.name + "」を削除しますか？この端末に保存された学校情報と評価を削除します。この操作は取り消せません。");
    if (!confirmed) return;
    try {
      await transaction("readwrite", function (store) { return store.delete(id); });
      await refreshSchools();
      notify("学校情報を削除しました。");
    } catch (error) {
      console.error("Unable to delete school:", error);
      notify("学校情報を削除できませんでした。 " + (error.message || ""), true);
    }
  }

  async function saveRating(perspectiveKey, stars) {
    const school = schoolById(state.ratingSchoolId);
    if (!school) return;
    const updated = Object.assign({}, school, { ratings: Object.assign({}, school.ratings || {}) });
    updated.ratings[perspectiveKey] = Object.assign({}, updated.ratings[perspectiveKey] || {});
    const rating = Object.assign({}, updated.ratings[perspectiveKey][state.ratingCriterion] || {});
    if (stars === null) delete rating.stars;
    else rating.stars = stars;
    updated.ratings[perspectiveKey][state.ratingCriterion] = rating;
    try {
      await transaction("readwrite", function (store) { return store.put(updated); });
      await refreshSchools();
    } catch (error) {
      console.error("Unable to save rating:", error);
      notify("評価を保存できませんでした。 " + (error.message || ""), true);
    }
  }

  async function saveComment(perspectiveKey) {
    const school = schoolById(state.ratingSchoolId);
    const textarea = document.querySelector('[data-comment="' + perspectiveKey + '"]');
    if (!school || !textarea) return;
    const old = school.ratings && school.ratings[perspectiveKey] && school.ratings[perspectiveKey][state.ratingCriterion] || {};
    const updated = Object.assign({}, school, { ratings: Object.assign({}, school.ratings || {}) });
    updated.ratings[perspectiveKey] = Object.assign({}, updated.ratings[perspectiveKey] || {});
    updated.ratings[perspectiveKey][state.ratingCriterion] = Object.assign({}, old, { comment: textarea.value.trim() });
    try {
      await transaction("readwrite", function (store) { return store.put(updated); });
      await refreshSchools();
      notify("コメントを保存しました。");
    } catch (error) {
      console.error("Unable to save rating comment:", error);
      notify("コメントを保存できませんでした。 " + (error.message || ""), true);
    }
  }

  function openDetail(id) {
    state.detailSchoolId = id;
    state.detailTab = "basic";
    state.detailRouteId = "";
    state.commuteNewRoute = false;
    state.expenseCategory = "admission";
    state.costMode = "actual";
    state.clubActivityId = "";
    state.clubNewActivity = false;
    state.pathwayRecordId = "";
    state.pathwayNewRecord = false;
    renderDetail();
  }

  function navigate(page) {
    closeDetail();
    closeForm();
    state.page = page;
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  document.addEventListener("click", async function (event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const action = button.dataset.action;
    const id = button.dataset.id;
    if (action === "new-school") openSchoolForm(null);
    else if (action === "edit") openSchoolForm(schoolById(id));
    else if (action === "detail") openDetail(id);
    else if (action === "close-detail" || (action === "close-detail-backdrop" && event.target === button)) closeDetail();
    else if (action === "close-form" || (action === "close-form-backdrop" && event.target === button)) closeForm();
    else if (action === "commute-add-route") {
      state.commuteNewRoute = true;
      state.detailRouteId = "";
      renderDetail();
    } else if (action === "commute-cancel-route") {
      state.commuteNewRoute = false;
      state.detailRouteId = "";
      renderDetail();
    } else if (action === "commute-delete-route") await deleteCommuteRoute(id);
    else if (action === "expense-edit") {
      state.expenseCategory = button.dataset.category;
      renderDetail();
    } else if (action === "expense-delete-category") await deleteExpenseCategory(button.dataset.category);
    else if (action === "cost-mode") {
      const activeSchool = schoolById(state.detailSchoolId);
      if (button.dataset.mode !== "supported" || activeSchool && getSupportScenario(activeSchool.expenses)) {
        state.costMode = button.dataset.mode;
        renderDetail();
      }
    } else if (action === "support-delete") await deleteSupportScenario();
    else if (action === "club-add") {
      state.clubActivityId = "";
      state.clubNewActivity = true;
      renderDetail();
    } else if (action === "club-cancel") {
      state.clubNewActivity = false;
      state.clubActivityId = "";
      renderDetail();
    } else if (action === "club-delete") await deleteClubActivity(id);
    else if (action === "pathway-add") {
      state.pathwayRecordId = "";
      state.pathwayNewRecord = true;
      renderDetail();
    } else if (action === "pathway-cancel") {
      state.pathwayNewRecord = false;
      state.pathwayRecordId = "";
      renderDetail();
    } else if (action === "pathway-delete") await deletePathwayRecord(id);
    else if (action === "favorite") await setFavorite(id);
    else if (action === "delete") await deleteSchool(id);
    else if (action === "go-compare") navigate("compare");
    else if (action === "go-ratings") navigate("ratings");
    else if (action === "compare-one") {
      state.compareIds.add(id);
      navigate("compare");
    } else if (action === "rating-category") {
      state.ratingCriterion = button.dataset.key;
      renderRatings();
    } else if (action === "detail-tab") {
      state.detailTab = button.dataset.key;
      renderDetail();
    } else if (action === "rate") {
      await saveRating(button.dataset.perspective, Number(button.dataset.value));
    } else if (action === "clear-rating") {
      await saveRating(button.dataset.perspective, null);
    } else if (action === "save-comment") await saveComment(button.dataset.perspective);
    else if (action === "backup-export") exportBackup();
    else if (action === "backup-import") document.getElementById("backup-file-input").click();
    else if (action === "delete-all-data") await deleteAllData();
    else if (action === "install-app") await installApp();
    else if (action === "retry") {
      try {
        state.db = await openDatabase();
        await seedSamplesIfEmpty();
        await refreshSchools();
      } catch (error) { showFatalError(error); }
    }
  });

  document.addEventListener("change", function (event) {
    const target = event.target;
    if (target.id === "backup-file-input") {
      const file = target.files && target.files[0];
      target.value = "";
      if (file) importBackup(file);
      return;
    }
    if (target.matches('[data-action="compare-toggle"]')) {
      if (target.checked) state.compareIds.add(target.dataset.id);
      else state.compareIds.delete(target.dataset.id);
      renderCompare();
    }
    if (target.matches("#rating-school-select")) {
      state.ratingSchoolId = target.value;
      renderRatings();
    }
    if (target.matches("#commute-route-select")) {
      state.commuteNewRoute = target.value === "__new__";
      state.detailRouteId = state.commuteNewRoute ? "" : target.value;
      renderDetail();
    }
    if (target.matches("#expense-category-select")) {
      state.expenseCategory = target.value;
      renderDetail();
    }
    if (target.matches("#club-activity-select")) {
      state.clubNewActivity = target.value === "__new__";
      state.clubActivityId = state.clubNewActivity ? "" : target.value;
      renderDetail();
    }
    if (target.matches("#pathway-record-select")) {
      state.pathwayNewRecord = target.value === "__new__";
      state.pathwayRecordId = state.pathwayNewRecord ? "" : target.value;
      renderDetail();
    }
    if (target.matches("[data-preference-weight]")) {
      updatePreferenceWeight(target.dataset.perspective, target.dataset.dimension, Number(target.value));
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      closeDetail();
      closeForm();
    }
  });

  nav.addEventListener("click", function (event) {
    const button = event.target.closest("[data-page]");
    if (button) navigate(button.dataset.page);
  });

  document.querySelectorAll("[data-page-link]").forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      navigate(link.dataset.pageLink);
    });
  });

  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    state.installPrompt = event;
    if (state.page === "home") renderHome();
  });

  window.addEventListener("appinstalled", function () {
    state.appInstalled = true;
    state.installPrompt = null;
    if (state.page === "home") renderHome();
  });

  state.appInstalled = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
    (window.navigator.standalone === true);
  registerServiceWorker();

  (async function init() {
    try {
      state.db = await openDatabase();
      state.preferences = await loadPreferences();
      await seedSamplesIfEmpty();
      await refreshSchools();
      if (state.schools.length) {
        state.schools.slice(0, 3).forEach(function (school) { state.compareIds.add(school.id); });
      }
      render();
    } catch (error) {
      showFatalError(error);
    }
  })();
})();
