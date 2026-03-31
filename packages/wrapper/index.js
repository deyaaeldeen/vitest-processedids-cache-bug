import { result } from "consumer";
import { foo } from "my-lib";
import { helperFoo } from "./helper.js";

export function getResult() {
  return { consumerResult: result, foo };
}
export function getHelperResult() {
  return helperFoo;
}
