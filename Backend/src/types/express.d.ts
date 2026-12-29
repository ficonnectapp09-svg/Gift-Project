import { Request } from 'express';
import { FamilySide } from '../constants/enums.js';

export interface AuthenticatedActor {
  id: string;
  email: string;
  name: string;
  userType: 'admin' | 'organizer' | 'bride_family' | 'groom_family' | 'host_family' | 'collection_executive' | 'guest';
  roleId?: string;
  roleName: string;
  roleSlug: string;
  permissions: string[];
  familySideScope?: FamilySide | null;
  isDemo?: boolean;
}

export interface AuthenticatedOrganizer {
  id: string;
  organizerCode: string;
  referralCode: string;
  fullName: string;
  email: string;
  approvalStatus: string;
  kycVerified: boolean;
}

export interface FamilyPortalContext {
  familyId: string;
  familySide: FamilySide;
  weddingId: string;
  familyCode: string;
  familyHeadName: string;
}

export interface CollectorPortalContext {
  executiveId: string;
  executiveCode: string;
  fullName: string;
  weddingId: string;
  familySide: FamilySide;
  assignmentId: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedActor;
      organizer?: AuthenticatedOrganizer;
      familyContext?: FamilyPortalContext;
      collectorContext?: CollectorPortalContext;
      rawBody?: Buffer;
    }
  }
}

export type AuthenticatedRequest = Request & { user: AuthenticatedActor };
