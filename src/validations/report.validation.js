import Joi from "joi";

export const postReportValidation = Joi.object({
  salesId: Joi.string().required(),
  customerId: Joi.string().required(),
  status: Joi.string().valid("accepted", "rejected").required(),
});

export const putReportValidation = Joi.object({
  status: Joi.string().valid("accepted", "rejected").required(),
});
