import { NextFunction, Request, Response } from 'express';
import { FamilySide } from '../constants/enums.js';
import { BrideFamily, GroomFamily } from '../models/index.js';
import { AppError } from '../utils/AppError.js';

export function assertFamilySideMatch(
  expectedSide: FamilySide,
  actualSide?: string | null,
  actorScope?: FamilySide | null
): void {
  if (actorScope && actorScope !== expectedSide) {
    throw new AppError(
      403,
      `Family-side isolation violation: ${actorScope} scope cannot access ${expectedSide} side records`,
      'FAMILY_ISOLATION_VIOLATION'
    );
  }
  if (actualSide && actualSide !== expectedSide) {
    throw new AppError(
      403,
      `Family-side isolation violation: expected '${expectedSide}' side but received '${actualSide}'`,
      'FAMILY_ISOLATION_VIOLATION'
    );
  }
}

export function enforceFamilySideRoute(fixedSide: FamilySide) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const actorScope = req.user?.familySideScope;
    if (actorScope && actorScope !== fixedSide) {
      throw new AppError(
        403,
        `Cross-family access denied for ${actorScope} scoped user on ${fixedSide} endpoint`,
        'FAMILY_ISOLATION_VIOLATION'
      );
    }
    if (req.body && typeof req.body === 'object' && 'familySide' in req.body) {
      assertFamilySideMatch(fixedSide, String(req.body.familySide));
    }
    if (req.query && typeof req.query === 'object' && 'familySide' in req.query) {
      assertFamilySideMatch(fixedSide, String(req.query.familySide));
    }
    next();
  };
}

export async function verifyFamilyBelongsToSide(familyId: string, side: FamilySide): Promise<void> {
  if (side === 'bride') {
    const exists = await BrideFamily.exists({ _id: familyId });
    if (!exists) {
      throw new AppError(400, 'Referenced familyId does not belong to Bride Family accounts', 'FAMILY_SIDE_MISMATCH');
    }
    return;
  }
  const exists = await GroomFamily.exists({ _id: familyId });
  if (!exists) {
    throw new AppError(400, 'Referenced familyId does not belong to Groom Family accounts', 'FAMILY_SIDE_MISMATCH');
  }
}
