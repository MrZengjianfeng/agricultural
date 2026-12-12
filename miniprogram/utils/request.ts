/**
 * 统一请求封装。页面和组件禁止直接 wx.request。
 * 成功时返回业务 data；HTTP 或业务 code 失败都走 reject。
 * 本地有 token 时自动写入 Authorization / token 头，业务接口不用再传。
 */
import { BASE_URL } from "../config/env";
import { getToken, pickToken } from "./auth";
import { userStore } from "../stores/user";

const TIMEOUT = 10000;
const SUCCESS_CODE = 200;
const UNAUTH_CODES = [401];

interface ApiBody {
  code?: unknown;
  msg?: unknown;
  message?: unknown;
  data?: unknown;
}

function isApiBody(value: unknown): value is ApiBody {
  return !!value && typeof value === "object";
}

function buildHeader(
  extra: Record<string, string> = {},
): Record<string, string> {
  const header: Record<string, string> = {
    "content-type": "application/json",
    accept: "application/json",
    ...extra,
  };
  const token = getToken();
  if (token) {
    header.Authorization = `${token}`;
  }
  return header;
}

function handleAuthExpired(): void {
  userStore.logout();
}

/** token 若在信封层（body.token）而不在 data 里，合并进对象 payload，方便登录后落库 */
function unwrapData(body: ApiBody): unknown {
  const payload = body.data;
  const token = pickToken(body);
  if (
    token &&
    payload &&
    typeof payload === "object" &&
    !Array.isArray(payload) &&
    !pickToken(payload)
  ) {
    return { ...payload, token };
  }
  return payload;
}

function pickMessage(body: unknown, fallback: string): string {
  if (!isApiBody(body)) return fallback;
  if (typeof body.msg === "string" && body.msg) return body.msg;
  if (typeof body.message === "string" && body.message) return body.message;
  return fallback;
}

/** 请求失败时弹出 toast。先关掉 loading，避免遮罩把提示一起关掉。 */
function showRequestError(message: string): void {
  wx.hideLoading({
    complete() {
      wx.showToast({
        title: message,
        icon: "none",
      });
    },
  });
}

interface RequestOptions {
  url: string;
  method?: WechatMiniprogram.RequestOption["method"];
  data?: WechatMiniprogram.RequestOption["data"];
  header?: Record<string, string>;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object") return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/** 去掉对象里值为 null / undefined 的字段。嵌套对象同样处理；0、false、空字符串保留。 */
function omitNullish(data: RequestOptions["data"]): RequestOptions["data"] {
  if (Array.isArray(data)) {
    return data.map((item) =>
      isPlainObject(item) || Array.isArray(item) ? omitNullish(item) : item,
    ) as RequestOptions["data"];
  }
  if (!isPlainObject(data)) return data;
  const result: Record<string, unknown> = {};
  Object.keys(data).forEach((key) => {
    const value = data[key];
    if (value === null || value === undefined) return;
    result[key] =
      isPlainObject(value) || Array.isArray(value) ? omitNullish(value) : value;
  });
  return result;
}

export function request({
  url,
  method = "GET",
  data,
  header = {},
}: RequestOptions): Promise<unknown> {
  const base = BASE_URL.trim().replace(/\/$/, "");
  const fullUrl = /^https?:\/\//i.test(url) ? url : `${base}${url}`;
  const payload = omitNullish(data);
  console.log("[request] send", { method, url: fullUrl, data: payload });

  return new Promise((resolve, reject) => {
    wx.request({
      url: fullUrl,
      method,
      data: payload,
      timeout: TIMEOUT,
      header: buildHeader(header),
      success(res) {
        const { statusCode, data: body } = res;
        console.log("[request] recv", {
          method,
          url: fullUrl,
          statusCode,
          body,
        });
        const bizCode = isApiBody(body) ? Number(body.code) : NaN;

        if (statusCode === 401 || UNAUTH_CODES.includes(bizCode)) {
          handleAuthExpired();
          const message = pickMessage(body, "登录已失效");
          showRequestError(message);
          reject(new Error(message));
          return;
        }

        if (statusCode < 200 || statusCode >= 300) {
          const message = pickMessage(body, "请求失败");
          showRequestError(message);
          reject(new Error(message));
          return;
        }

        if (!Number.isNaN(bizCode) && bizCode !== SUCCESS_CODE) {
          const message = pickMessage(body, "请求失败");
          showRequestError(message);
          reject(new Error(message));
          return;
        }

        if (
          isApiBody(body) &&
          Object.prototype.hasOwnProperty.call(body, "data")
        ) {
          resolve(unwrapData(body));
          return;
        }
        resolve(body);
      },
      fail(err) {
        console.log("[request] fail", { method, url: fullUrl, err });
        const message = "网络异常";
        showRequestError(message);
        reject(new Error(err.errMsg || message));
      },
    });
  });
}
