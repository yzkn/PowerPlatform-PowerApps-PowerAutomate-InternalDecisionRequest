// 稟議（Request）のフォーム: 承認の状況に合わせて、入力できる項目と選べる状況を切り替える。
// 承認の状況は、申請と取り下げのほかはフロー「稟議の承認」が書き込む。
var TameikeForm = window.TameikeForm || {};
window.TameikeForm = TameikeForm;

(function () {
  "use strict";
  const APPROVED = 128240000; // 可決
  const CONDITIONAL = 128240001; // 条件付可決
  const ON_HOLD = 128240002; // 保留
  const RETURNED = 128240003; // 差戻
  const REJECTED = 128240004; // 却下
  const DRAFT = 128240005; // 下書き
  const APPLIED = 128240006; // 申請中
  const WITHDRAWN = 128240007; // 取り下げ
  // 今の状況から、フォームで選べる状況
  const NEXT = {
    [DRAFT]: [APPLIED],
    [RETURNED]: [APPLIED, WITHDRAWN],
    [ON_HOLD]: [APPLIED, WITHDRAWN],
    [APPLIED]: [WITHDRAWN],
    [WITHDRAWN]: [DRAFT],
  };
  // 申請した後は変えられない項目（Notes は、いつでも書ける）
  const LOCKED = ["ya_id", "ya_proposer", "ya_subject", "ya_summary", "ya_seller", "ya_price", "ya_paymentmethod", "ya_attachment"];
  const REQUIRED = ["ya_subject", "ya_price"]; // 申請に必要な項目
  const MESSAGE = {
    [APPROVED]: "可決された稟議は変更できません。",
    [CONDITIONAL]: "条件付きで可決された稟議は変更できません。条件は、コメントの一覧で確認してください。",
    [REJECTED]: "却下された稟議は変更できません。",
    [APPLIED]: "承認を待っています。内容を変更するときは、取り下げてから下書きに戻してください。",
    [ON_HOLD]: "承認が保留されています。同じ内容でもう一度承認を求めるときは「申請中」に、内容を変更するときは「取り下げ」にしてください。",
    [WITHDRAWN]: "取り下げた稟議です。変更するときは、下書きに戻してください。",
  };
  const NOTICE = "ya_status";

  const status = (form) => {
    const v = form.getAttribute("ya_approvalstatus").getValue();
    return v === null ? DRAFT : v; // 1.0.0.0 で登録した稟議は、空のことがある
  };

  function checkRequired(form) {
    const level = status(form) === APPLIED ? "required" : "none";
    REQUIRED.forEach((name) => {
      const attribute = form.getAttribute(name);
      if (attribute) {
        attribute.setRequiredLevel(level);
      }
    });
  }

  // 保存されている状況に合わせる
  function refresh(form) {
    const saved = status(form);
    const isNew = !form.data.entity.getId();
    const control = form.getControl("ya_approvalstatus");
    // 添付ファイルは保存した後に登録するので、新規のフォームでは下書きだけにする
    const next = isNew ? [] : NEXT[saved] || [];
    if (control) {
      const options = form.getAttribute("ya_approvalstatus").getOptions();
      control.clearOptions();
      options.filter((o) => o.value === saved || next.includes(o.value)).forEach((o) => control.addOption(o));
      control.setDisabled(next.length === 0);
    }
    const editable = saved === DRAFT || saved === RETURNED;
    LOCKED.forEach((name) => {
      const c = form.getControl(name);
      if (c) {
        c.setDisabled(!editable);
      }
    });
    form.ui.clearFormNotification(NOTICE);
    if (MESSAGE[saved]) {
      form.ui.setFormNotification(MESSAGE[saved], "INFO", NOTICE);
    }
    // 一度決まった状況を、空に戻せないようにする
    const attribute = form.getAttribute("ya_approvalstatus");
    attribute.setRequiredLevel(attribute.getValue() === null ? "none" : "required");
    checkRequired(form);
  }

  TameikeForm.onLoad = function (context) {
    const form = context.getFormContext();
    form.getAttribute("ya_approvalstatus").addOnChange(() => checkRequired(form));
    form.data.entity.addOnPostSave(() => refresh(form));
    if (form.data.addOnLoad) {
      form.data.addOnLoad(() => refresh(form)); // [最新の情報に更新] の後
    }
    refresh(form);
  };
})();
