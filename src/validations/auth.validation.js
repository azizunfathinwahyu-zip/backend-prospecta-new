import Joi from "joi";

export const userRegisterValidation = Joi.object({
  username: Joi.string().min(3).max(30).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  role: Joi.string().required(),
  image: Joi.string().allow(null, "").optional(),
});

export const userLoginValidation = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

export const verifyUserValidation = Joi.object({
  email: Joi.string().email().required(),
});

export const verifyOtpValidation = Joi.object({
  email: Joi.string().email().required(),
  otp: Joi.string().length(6).required(),
});

export const resetPassValidation = Joi.object({
  email: Joi.string().email().required(),
  credentialToken: Joi.string().required(),
  password: Joi.string().min(8).required(),
});

export const refreshTokenValidation = Joi.object({
  token: Joi.string().required(),
});
