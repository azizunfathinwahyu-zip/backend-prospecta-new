import Joi from "joi";

export const courtValidation = Joi.object({
  name: Joi.string().required(),
  courtType: Joi.string().required(),
  address: Joi.string().required(),
  contact: Joi.string().required(),
});
