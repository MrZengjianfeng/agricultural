import { request } from "../utils/request";

// 微信登录
export const fetchWxLogin = (params: any) => {
  return request({
    url: "/api/user/wxLogin",
    method: "POST",
    data: params,
  });
};

// 手机号登录
export const fetchPhoneLogin = (params: any) => {
  return request({
    url: "/api/user/phoneLogin",
    method: "POST",
    data: params,
  });
};

// 发送验证码
// phone: 手机号
export const fetchSendSms = (params: any) => {
  return request({
    url: "/api/system/sendSmsCode",
    method: "POST",
    data: params,
  });
};

// 获取首页轮播图
export const fetchBannerList = () => {
  return request({
    url: "/api/banner/getUseList",
    method: "GET",
    data: {},
  });
};

// 获取分类列表 在首页显示的
export const fetchCategoryInHome = () => {
  return request({
    url: "/api/category/getCategoryInHome",
    method: "GET",
    data: {},
  });
};

// 获取分类列表
export const fetchCategoryList = (params: any) => {
  return request({
    url: "/api/category/getList",
    method: "GET",
    data: params,
  });
};

// 获取商品列表
export const fetchGoodsCursorPage = (params: any) => {
  return request({
    url: "/api/groupInfo/getGoodsCursorPage",
    method: "GET",
    data: params,
  });
};
