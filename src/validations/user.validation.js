import Joi from "joi";

export const postUserValidation = Joi.object({
  username: Joi.string().min(3).max(30).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  role: Joi.string().required(),
  image: Joi.string().allow(null, "").optional(),
});

export const putUserValidation = Joi.object({
  username: Joi.string().min(3).max(30).required(),
  email: Joi.string().email().required(),
  role: Joi.string().required(),
  password: Joi.string().min(8).allow(null, "").optional(),
});

export const putUserProfileValidation = Joi.object({
  username: Joi.string().min(3).max(30).required(),
  email: Joi.string().email().required(),
  role: Joi.string().optional(),
  image: Joi.string().allow(null, "").optional(),
});

export const putUserPasswordValidation = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
});
