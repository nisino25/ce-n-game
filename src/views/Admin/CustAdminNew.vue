<template>
  <div class="member-admin">
    <header class="page-header">
      <button type="button" class="back-button" @click="$router.push({ name: 'Home' })">← もどる</button>
      <h1>会員情報管理</h1>
    </header>

    <!-- 人数（押すとそのチームだけ表示） -->
    <div class="summary">
      <button
        v-for="card in summaryCards"
        :key="card.key"
        type="button"
        class="summary-card"
        :class="['team-' + card.key, { active: teamFilter === card.key }]"
        @click="teamFilter = card.key"
      >
        <span class="summary-label">{{ card.label }}</span>
        <span class="summary-count">{{ card.count }}<small>人</small></span>
      </button>
    </div>

    <section class="panel">
      <div class="search-row">
        <input v-model.trim="searchText" type="search" placeholder="会員名または cenId でしぼりこみ" />
        <button :disabled="loading" @click="loadAllMembers">
          {{ loading ? "読み込み中..." : "再読み込み" }}
        </button>
      </div>

      <p class="message">{{ message || visibleMembers.length + "人を表示しています。" }}</p>

      <div v-if="visibleMembers.length" class="table-wrap">
        <table>
          <thead>
            <tr>
              <th
                v-for="column in columns"
                :key="column.key"
                :class="{ num: column.num }"
                :aria-sort="sortKey === column.key ? (sortAsc ? 'ascending' : 'descending') : 'none'"
              >
                <button type="button" class="sort-button" @click="sortBy(column)">
                  {{ column.label }}<span class="sort-mark">{{ sortKey === column.key ? (sortAsc ? "▲" : "▼") : "" }}</span>
                </button>
              </th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="member in visibleMembers"
              :key="member.docId"
              :class="['team-' + teamKey(member.team), { selected: selectedMember && selectedMember.docId === member.docId }]"
              @click="selectMember(member)"
            >
              <td class="name-cell">
                <div class="who">
                  <span class="avatar" :class="{ blank: !member.avatar }" aria-hidden="true" v-html="avatarOf(member)"></span>
                  <div>
                    <div class="member-name">
                      {{ member.name || "未登録" }}
                      <span v-if="member.isAdmin === true" class="admin-badge">管理者</span>
                    </div>
                    <div class="cen-id">{{ member.cenId || "cenId 未登録" }}</div>
                  </div>
                </div>
              </td>
              <td><span class="team-chip">{{ teamName(member.team) }}</span></td>
              <td class="nowrap">{{ formatDate(member.createdAt) }}</td>
              <td class="nowrap">{{ formatDate(member.enteredMonitorRoomAt) }}</td>
              <td class="num">{{ countText(ownedCounts, member) }}</td>
              <td class="num">{{ countText(registeredCounts, member) }}</td>
              <td class="nowrap">
                <span :class="isIntroDone(member) ? 'status-true' : 'status-false'">
                  {{ isIntroDone(member) ? "完了" : "未完了" }}
                </span>
              </td>
              <td>
                <button
                  type="button"
                  class="edit-button"
                  title="詳細・編集"
                  :aria-label="(member.name || '未登録') + 'の詳細・編集'"
                  @click.stop="selectMember(member)"
                >✏️</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p v-else-if="searched && !loading">該当する会員が見つかりません。</p>
    </section>

    <!-- 会員情報の編集 -->
    <div v-if="selectedMember" class="modal-backdrop">
    <section class="modal" role="dialog" aria-modal="true" :class="'team-' + teamKey(selectedMember.team)">
      <header class="modal-header">
        <div class="who">
          <span class="avatar avatar-large" :class="{ blank: !selectedMember.avatar }" aria-hidden="true" v-html="avatarOf(selectedMember)"></span>
          <div>
            <div class="member-name">{{ selectedMember.name || "未登録" }}</div>
            <span class="team-chip">{{ teamName(selectedMember.team) }}</span>
            <span v-if="selectedMember.isAdmin === true" class="admin-badge">管理者</span>
          </div>
        </div>
        <button type="button" class="secondary" @click="cancelEdit">✕ とじる</button>
      </header>

      <dl class="facts">
        <div><dt>登録日</dt><dd>{{ formatDate(selectedMember.createdAt) }}</dd></div>
        <div><dt>最終アクセス</dt><dd>{{ formatDate(selectedMember.enteredMonitorRoomAt) }}</dd></div>
        <div><dt>所持カード</dt><dd>{{ countText(ownedCounts, selectedMember) }}</dd></div>
        <div><dt>登録カード</dt><dd>{{ countText(registeredCounts, selectedMember) }}</dd></div>
      </dl>

      <h2>会員情報の編集</h2>

      <p class="note">
        内部ドキュメントID：{{ selectedMember.docId }}
      </p>

      <label for="member-name">会員名（name）</label>
      <input
        id="member-name"
        v-model.trim="form.name"
        type="text"
      />

      <label for="member-team">所属チーム（team）</label>
      <select id="member-team" v-model="form.team">
        <option value="earth">土チーム</option>
        <option value="water">水チーム</option>
        <option value="air">風チーム</option>
      </select>

      <label for="member-cenid">会員ID（cenId）</label>
      <input
        id="member-cenid"
        v-model.trim="form.cenId"
        type="text"
      />

      <!-- ▼ イントロ完了状態の編集 (valueを文字列で扱い、確実に同期) ▼ -->
      <label for="member-intro">イントロ完了フラグ（introCompleted）</label>
      <select id="member-intro" v-model="form.introCompleted">
        <option value="true">完了済み（true）</option>
        <option value="false">未完了（false）</option>
      </select>

      <p class="note">
        cenIdを変更すると、次回ログイン時の会員照合に
        影響します。変更前に正しいIDか確認してください。
      </p>

      <div class="button-row">
        <button
          :disabled="saving"
          @click="saveMember"
        >
          {{ saving ? "保存中..." : "変更を保存" }}
        </button>

        <button class="secondary" @click="cancelEdit">
          キャンセル
        </button>

        <button 
          class="danger-button" 
          :disabled="saving || deleting" 
          @click="deleteMember"
        >
          {{ deleting ? "削除中..." : "会員を削除する" }}
        </button>
      </div>

      <p v-if="saveMessage" class="message">
        {{ saveMessage }}
      </p>

      <!-- チュートリアル完了状態の編集 -->
      <div class="future-area">
        <h2>チュートリアル完了状態</h2>
        <div class="key-grid">
          <div>
            <label for="tutorial-hiratsuka">平塚市のチュートリアル</label>
            <select id="tutorial-hiratsuka" v-model="form.tutorialCleared.hiratsuka">
              <option :value="true">完了済み（true）</option>
              <option :value="false">未完了（false）</option>
            </select>
          </div>
          <div>
            <label for="tutorial-kushiro">釧路市のチュートリアル</label>
            <select id="tutorial-kushiro" v-model="form.tutorialCleared.kushiro">
              <option :value="true">完了済み（true）</option>
              <option :value="false">未完了（false）</option>
            </select>
          </div>
        </div>
        <p class="note">
          保存すると、Firestore上のチュートリアル完了フラグが更新されます。
        </p>

        <!-- カギの本数 -->
        <div class="future-area">
          <h2>洞窟のカギ</h2>
          <p v-if="keyLoading" class="note">
            カギの情報を読み込み中です...
          </p>
          <div v-else class="key-grid">
            <div v-for="area in caveAreas" :key="area.id">
              <label :for="'key-' + area.id">
                {{ area.name }}のカギ
              </label>
              <input
                :id="'key-' + area.id"
                v-model.number="keyForm[area.id]"
                type="number"
                min="0"
                step="1"
              />
            </div>
          </div>

          <div class="button-row">
            <button
              :disabled="keyLoading || keySaving"
              @click="saveCaveKeyCounts"
            >
              {{ keySaving ? "保存中..." : "カギの本数を保存" }}
            </button>
            <button
              class="secondary"
              :disabled="keyLoading || keySaving"
              @click="loadMemberKeys"
            >
              再読み込み
            </button>
          </div>
          <p v-if="keyMessage" class="message">
            {{ keyMessage }}
          </p>
          <p class="note">
            保存すると、選択した会員のFirestore上のカギの本数が更新されます。
          </p>
        </div>
      </div>
    </section>
    </div>
  </div>
</template>

<script>
import db from "@/firebase.js";
import firebase from "firebase/compat/app";
import "firebase/compat/firestore";
import { CAVE_AREAS, CAVE_AREA_IDS } from "../CaveAdventure/caveAreas.js";

export default {
  name: "MemberAdminNew",
  mounted() {
    this.loadAllMembers();
  },

  data() {
    return {
      searchText: "",
      teamFilter: "all",
      sortKey: "created",
      sortAsc: false,
      columns: [
        { key: "name", label: "会員名", asc: true },
        { key: "team", label: "チーム", asc: true },
        { key: "created", label: "登録日" },
        { key: "accessed", label: "最終アクセス" },
        { key: "owned", label: "所持カード", num: true },
        { key: "registered", label: "登録カード", num: true },
        { key: "intro", label: "イントロ", asc: true }
      ],
      ownedCounts: null,      // uid → 持っているカードの枚数（食べられた分は除く）
      registeredCounts: null, // uid → 生き物スキャンで登録したカードの枚数
      members: [],
      selectedMember: null,

      form: {
        name: "",
        team: "",
        cenId: "",
        introCompleted: "false", // selectの初期化用に文字列で定義
        tutorialCleared: {
          hiratsuka: false,
          kushiro: false
        }
      },

      loading: false,
      saving: false,
      deleting: false,
      searched: false,
      message: "",
      saveMessage: "",

      caveAreas: CAVE_AREA_IDS.map(id => ({
        id,
        name: CAVE_AREAS[id].name
      })),
      keyForm: {
        kanagawa: 0,
        hokkaido: 0,
        kyoto: 0
      },
      keyLoading: false,
      keySaving: false,
      keyMessage: ""
    };
  },

  computed: {
    summaryCards() {
      const count = key => this.members.filter(m => this.teamKey(m.team) === key).length;
      const cards = [{ key: "all", label: "会員ぜんぶ", count: this.members.length }];
      ["water", "earth", "air"].forEach(key => cards.push({ key, label: this.teamName(key), count: count(key) }));
      if (count("none")) cards.push({ key: "none", label: "チーム未設定", count: count("none") });
      cards.push({ key: "admin", label: "管理者", count: this.members.filter(m => m.isAdmin === true).length });
      return cards;
    },

    visibleMembers() {
      const keyword = this.searchText.toLowerCase();
      const list = this.members.filter(m =>
        (this.teamFilter === "all" ||
          (this.teamFilter === "admin" ? m.isAdmin === true : this.teamKey(m.team) === this.teamFilter)) &&
        (!keyword || `${m.name || ""} ${m.cenId || ""}`.toLowerCase().includes(keyword))
      );
      const value = {
        name: m => m.name || "",
        team: m => ["water", "earth", "air", "none"].indexOf(this.teamKey(m.team)),
        created: m => this.toMillis(m.createdAt),
        accessed: m => this.toMillis(m.enteredMonitorRoomAt),
        owned: m => this.ownedCounts?.[m.docId] || 0,
        registered: m => this.registeredCounts?.[m.docId] || 0,
        intro: m => Number(this.isIntroDone(m))
      }[this.sortKey];
      const direction = this.sortAsc ? 1 : -1;
      return list.sort((a, b) => {
        const x = value(a), y = value(b);
        if (this.sortKey === "name" && !x !== !y) return x ? -1 : 1;
        return direction * (typeof x === "string" ? x.localeCompare(y, "ja") : x - y);
      });
    }
  },

  methods: {
    async loadAllMembers() {
      this.loading = true;
      this.searched = false;
      this.message = "";
      this.selectedMember = null;
      try {
        const snapshot = await db.collection("users").get();
        this.members = snapshot.docs.map(doc => ({
          ...doc.data(),
          docId: doc.id
        }));
        this.searched = true;
        this.loadCardCounts();
      } catch (error) {
        console.error("全会員取得エラー:", error);
        this.message =
          "会員一覧を取得できませんでした。Firestoreの読み取り権限を確認してください。";
      } finally {
        this.loading = false;
      }
    },

    async loadCardCounts() {
      try {
        const [instances, cards] = await Promise.all([
          db.collection("cardInstances").get(),
          db.collection("cards").where("source", "==", "scan").get()
        ]);
        const tally = (snapshot, keep) => {
          const counts = {};
          snapshot.forEach(doc => {
            const data = doc.data();
            if (data.ownerUid && keep(data)) counts[data.ownerUid] = (counts[data.ownerUid] || 0) + 1;
          });
          return counts;
        };
        this.ownedCounts = tally(instances, data => data.status !== "eaten");
        this.registeredCounts = tally(cards, () => true);
      } catch (error) {
        console.error("カード枚数の取得エラー:", error);
        this.message = "カードの枚数を取得できませんでした。";
      }
    },

    // 枚数。まだ読み込めていないときは「…」
    countText(counts, member) {
      return counts ? `${counts[member.docId] || 0}枚` : "…";
    },

    // アバターを作っていない人は null（空白の丸を出す）
    avatarOf(member) {
      return member.avatar ? this.$buildAvatar(member.avatar) : null;
    },

    // 同じ見出しをもう一度押すと、逆順になる
    sortBy(column) {
      if (this.sortKey === column.key) {
        this.sortAsc = !this.sortAsc;
      } else {
        this.sortKey = column.key;
        this.sortAsc = Boolean(column.asc);
      }
    },

    teamKey(team) {
      return ["water", "earth", "air"].includes(team) ? team : "none";
    },

    isIntroDone(member) {
      return member.introCompleted === true || member.introCompleted === "true";
    },

    toMillis(value) {
      if (!value) return 0;
      if (typeof value.toMillis === "function") return value.toMillis();
      return new Date(value).getTime() || 0;
    },

    formatDate(value) {
      const millis = this.toMillis(value);
      return millis ? new Date(millis).toLocaleDateString("ja-JP") : "記録なし";
    },

    async loadMemberKeys() {
      if (!this.selectedMember || !this.selectedMember.cenId) {
        this.keyMessage = "会員ID（cenId）がありません。";
        return;
      }
      this.keyLoading = true;
      this.keyMessage = "";
      try {
        const cenId = String(this.selectedMember.cenId);
        const entries = await Promise.all(
          CAVE_AREA_IDS.map(async areaId => {
            const docId = `${encodeURIComponent(cenId)}_${areaId}`;
            const snapshot = await db
              .collection("caveKeys")
              .doc(docId)
              .get();
            const count = snapshot.exists
              ? Number(snapshot.data().count) || 0
              : 0;
            return [areaId, Math.max(0, count)];
          })
        );
        this.keyForm = Object.fromEntries(entries);
        this.keyMessage = "カギの本数を読み込みました。";
      } catch (error) {
        console.error("カギの読み込みエラー:", error);
        this.keyMessage =
          "カギを読み込めませんでした。Firestoreの権限を確認してください。";
      } finally {
        this.keyLoading = false;
      }
    },

    async saveCaveKeyCounts() {
      if (
        !this.selectedMember ||
        !this.selectedMember.cenId ||
        this.keySaving
      ) {
        this.keyMessage = "対象会員のcenIdを確認してください。";
        return;
      }
      for (const areaId of CAVE_AREA_IDS) {
        const count = Number(this.keyForm[areaId]);
        if (!Number.isInteger(count) || count < 0) {
          this.keyMessage =
            "カギの本数は0以上の整数で入力してください。";
          return;
        }
      }
      this.keySaving = true;
      this.keyMessage = "";
      try {
        const cenId = String(this.selectedMember.cenId);
        const batch = db.batch();
        for (const areaId of CAVE_AREA_IDS) {
          const docId = `${encodeURIComponent(cenId)}_${areaId}`;
          const docRef = db.collection("caveKeys").doc(docId);
          batch.set(
            docRef,
            {
              cenId,
              areaId,
              count: Number(this.keyForm[areaId]),
              updatedAt:
                firebase.firestore.FieldValue.serverTimestamp()
            },
            { merge: true }
          );
        }
        await batch.commit();
        this.keyMessage = "カギの本数を保存しました。";
      } catch (error) {
        console.error("カギの保存エラー:", error);
        this.keyMessage =
          "保存できませんでした。Firestoreの書き込み権限を確認してください。";
      } finally {
        this.keySaving = false;
      }
    },

    teamName(team) {
      const names = {
        earth: "土チーム",
        water: "水チーム",
        air: "風チーム"
      };
      return names[team] || team || "未設定";
    },

    async selectMember(member) {
      this.selectedMember = { ...member };
      // selectで扱いやすいよう文字列 "true" / "false" に変換
      const initialIntro = (member.introCompleted === true || member.introCompleted === "true") ? "true" : "false";

      this.form = {
        name: member.name || "",
        team: member.team || "",
        cenId: member.cenId || "",
        introCompleted: initialIntro,
        tutorialCleared: {
          hiratsuka: Boolean(member.tutorialCleared?.hiratsuka),
          kushiro: Boolean(member.tutorialCleared?.kushiro)
        }
      };
      this.saveMessage = "";
      this.keyMessage = "";
      this.keyForm = { kanagawa: 0, hokkaido: 0, kyoto: 0 };

      try {
        const doc = await db.collection("users").doc(member.docId).get();
        if (doc.exists) {
          const freshData = doc.data();
          const isFreshTrue = freshData.introCompleted === true || freshData.introCompleted === "true";

          this.selectedMember = {
            ...freshData,
            docId: doc.id,
            introCompleted: isFreshTrue
          };

          this.form.introCompleted = isFreshTrue ? "true" : "false";
          this.form.tutorialCleared = {
            hiratsuka: Boolean(freshData.tutorialCleared?.hiratsuka),
            kushiro: Boolean(freshData.tutorialCleared?.kushiro)
          };
        }
      } catch (error) {
        console.error("会員情報の再取得エラー:", error);
      }
      await this.loadMemberKeys();
    },

    async deleteMember() {
      if (!this.selectedMember || this.deleting) return;

      const memberName = this.form.name || "この会員";
      const confirmed = window.confirm(
        `本当に「${memberName}」のデータを削除しますか？\nこの操作は元に戻せません。`
      );
      if (!confirmed) return;

      this.deleting = true;
      this.saveMessage = "";

      try {
        const docId = this.selectedMember.docId;
        const team = this.selectedMember.team;
        const cenId = this.selectedMember.cenId;

        const batch = db.batch();

        const userRef = db.collection("users").doc(docId);
        batch.delete(userRef);

        if (["earth", "water", "air"].includes(team)) {
          const teamRef = db.collection("teams").doc(team);
          batch.update(teamRef, {
            members: firebase.firestore.FieldValue.arrayRemove(docId)
          });
        }

        if (cenId) {
          const areaIds = ["kanagawa", "hokkaido", "kyoto"];
          for (const areaId of areaIds) {
            const keyDocId = `${encodeURIComponent(cenId)}_${areaId}`;
            const keyRef = db.collection("caveKeys").doc(keyDocId);
            batch.delete(keyRef);
          }
        }

        await batch.commit();

        this.members = this.members.filter(m => m.docId !== docId);
        this.selectedMember = null;
        this.saveMessage = "";

        alert("会員データを削除しました。");
      } catch (error) {
        console.error("会員削除エラー:", error);
        this.saveMessage =
          "削除できませんでした。Firestoreの権限を確認してください。";
      } finally {
        this.deleting = false;
      }
    },

    cancelEdit() {
      this.selectedMember = null;
      this.saveMessage = "";
    },

    async saveMember() {
      if (!this.selectedMember || this.saving) return;
      if (!this.form.name || !this.form.cenId) {
        this.saveMessage = "名前とcenIdを入力してください。";
        return;
      }

      const oldMember = this.selectedMember;
      const newTeam = this.form.team;
      const newCenId = this.form.cenId;
      const isIntroCompleted = String(this.form.introCompleted) === "true";
      this.saving = true;
      this.saveMessage = "";

      try {
        const userRef = db.collection("users").doc(oldMember.docId);

        const updateData = {
          name: this.form.name,
          team: newTeam,
          cenId: newCenId,
          introCompleted: isIntroCompleted,
          tutorialCleared: {
            hiratsuka: Boolean(this.form.tutorialCleared?.hiratsuka),
            kushiro: Boolean(this.form.tutorialCleared?.kushiro)
          },
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };
        await userRef.set(updateData, { merge: true });

        // ローカル状態の更新
        const updatedMember = {
          ...oldMember,
          ...updateData,
          docId: oldMember.docId
        };

        this.selectedMember = updatedMember;
        this.members = this.members.map(m => m.docId === oldMember.docId ? updatedMember : m);
        this.saveMessage = "会員情報を保存しました。";
      } catch (error) {
        console.error("会員情報保存エラー:", error);
        this.saveMessage = `保存失敗: ${error.message}`;
      } finally {
        this.saving = false;
      }
    }
  }
};
</script>

<style scoped>
.page-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}
.back-button {
  padding: 6px 14px;
  border: 1px solid #94a3b8;
  border-radius: 8px;
  background: #fff;
  color: #1e293b;
  font-size: 14px;
  font-weight: bold;
  cursor: pointer;
}

.member-admin {
  max-width: 1100px;
  min-height: 100vh;
  margin: 0 auto;
  padding: 12px 16px 24px;
  background: #f4f6f5;
  color: #26332b;
}

/* チームの色（陣取りの TEAM_COLORS を、白地で読める濃さにしたもの） */
.team-all { --team: #286746; --team-bg: #eaf3ee; }
.team-water { --team: #00796b; --team-bg: #e0f7f4; }
.team-earth { --team: #b45f12; --team-bg: #fff1e2; }
.team-none { --team: #68756d; --team-bg: #eef0ef; }
.team-air { --team: #4d7c0f; --team-bg: #f0f9df; }

.summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 10px;
  margin-bottom: 16px;
}
button.summary-card {
  display: flex;
  flex-direction: column;
  padding: 12px 14px;
  border: 2px solid transparent;
  border-radius: 10px;
  background: var(--team-bg);
  color: var(--team);
  text-align: left;
}
button.summary-card.active { border-color: var(--team); }
.summary-label { font-size: 13px; font-weight: 700; }
.summary-count { font-size: 28px; font-weight: 800; }
.summary-count small { margin-left: 2px; font-size: 13px; }

tbody tr { cursor: pointer; }
tbody tr td:first-child { border-left: 5px solid var(--team); }
tbody tr:hover, tbody tr.selected { background: var(--team-bg); }
.member-name { color: var(--team); font-size: 16px; font-weight: 800; }
.team-chip {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--team-bg);
  color: var(--team);
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}
.num { text-align: right; white-space: nowrap; }
.nowrap { white-space: nowrap; }
.name-cell { min-width: 170px; }
.name-cell .cen-id { max-width: 130px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.team-admin { --team: #334155; --team-bg: #e8ecf2; }
.who { display: flex; align-items: center; gap: 10px; }
.avatar {
  flex: none;
  width: 44px;
  height: 44px;
  overflow: hidden;
  border: 3px solid var(--team);
  border-radius: 50%;
}
.avatar-large { width: 64px; height: 64px; }
.avatar :deep(svg) { display: block; width: 100%; height: 100%; }
.admin-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  background: #334155;
  color: #fff;
  font-size: 11px;
  font-weight: 800;
  white-space: nowrap;
}
button.sort-button {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  font-weight: 700;
}
.sort-mark { display: inline-block; width: 1.2em; font-size: 10px; }
.avatar.blank { background: #e3e7e5; }
button.edit-button {
  width: 36px;
  height: 36px;
  padding: 0;
  border: 1px solid #d8e0da;
  border-radius: 50%;
  background: #fff;
  font-size: 16px;
}
button.edit-button:hover { border-color: var(--team); }

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  overflow-y: auto;
  padding: 24px 12px;
  background: rgba(15, 23, 20, 0.6);
}
.modal {
  text-align: left;
  width: 100%;
  max-width: 640px;
  padding: 0 20px 24px;
  border-top: 8px solid var(--team);
  border-radius: 12px;
  background: #fff;
}
.modal-header {
  position: sticky;
  top: -24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 14px 0;
  border-bottom: 1px solid #e0e5e1;
  background: #fff;
}
.modal-header .member-name { font-size: 22px; }
.facts { display: flex; flex-wrap: wrap; gap: 24px; }
.facts dt { color: #65736a; font-size: 12px; }
.facts dd { margin: 0; font-size: 18px; font-weight: 700; }

h1 {
  margin: 0;
  font-size: 20px;
}

h2 {
  margin-top: 0;
  font-size: 20px;
}

.panel {
  margin-bottom: 24px;
  padding: 20px;
  border: 1px solid #d8e0da;
  border-radius: 10px;
  background: #fff;
}

.search-row,
.button-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

input,
select {
  box-sizing: border-box;
  width: 100%;
  margin: 6px 0 16px;
  padding: 10px;
  border: 1px solid #bbc8be;
  border-radius: 5px;
  font-size: 15px;
}

.search-row input {
  flex: 1;
  min-width: 220px;
  margin: 0;
}

button {
  padding: 10px 16px;
  border: 0;
  border-radius: 5px;
  background: #286746;
  color: white;
  cursor: pointer;
}

button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

button.secondary {
  background: #68756d;
}

label {
  display: block;
  font-weight: 600;
}

/* 見出しを固定するため、表の中だけをスクロールさせる */
.table-wrap {
  max-height: 70vh;
  overflow: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 16px;
}

th,
td {
  padding: 8px 6px;
  border-bottom: 1px solid #e0e5e1;
  text-align: left;
}

th {
  position: sticky;
  top: 0;
  z-index: 1;
  background: #f1f5f2;
  white-space: nowrap;
}

.cen-id {
  overflow-wrap: anywhere;
  color: #7a877f;
  font-size: 11px;
}

.status-true {
  color: #16a34a;
  font-weight: bold;
}
.status-false {
  color: #dc2626;
  font-weight: bold;
}

.message {
  color: #285b3d;
  overflow-wrap: anywhere;
}

.note {
  color: #65736a;
  font-size: 13px;
}

.future-area {
  margin-top: 28px;
  padding-top: 20px;
  border-top: 1px solid #d8e0da;
}

.key-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  margin-top: 16px;
}
@media (max-width: 600px) {
  .key-grid {
    grid-template-columns: 1fr;
  }
}

button.danger-button {
  background: #dc2626;
  margin-left: auto;
}
button.danger-button:hover {
  background: #b91c1c;
}
</style>