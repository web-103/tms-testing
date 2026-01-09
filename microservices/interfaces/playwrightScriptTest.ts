import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface IPlaywrightScriptTest extends BaseModelAttributes {
  action?: string;
  assertOption?: string;
  isDeleted?: boolean;
  playwrightScriptId?: number;
  selector?: string;
}

export type PlaywrightScriptTestAttributes = Optional<
  IPlaywrightScriptTest,
  "id"
>;

export class PlaywrightScriptTestModel
  extends Model<IPlaywrightScriptTest, PlaywrightScriptTestAttributes>
  implements IPlaywrightScriptTest
{
  action?: string;
  assertOption?: string;
  createdAt: Date;
  deletedAt?: Date;
  id: number;
  isDeleted?: boolean;
  playwrightScriptId?: number;
  selector?: string;
  updatedAt: Date;
}
