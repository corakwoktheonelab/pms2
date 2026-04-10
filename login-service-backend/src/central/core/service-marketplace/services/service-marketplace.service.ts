import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { execFile, spawn } from 'child_process';
import { promises as fs } from 'fs';
import * as os from 'os';
import * as path from 'path';
import { promisify } from 'util';
import { CentralPrismaService } from '../../../../lib/prisma/central.prisma.service';
import { OsRegistryService } from '../../os-registry/services/os-registry.service';

type UserClaims = Record<string, any>;
type GiteaRepo = { owner: string; name: string; fullName: string };
type ParsedManifestResult = {
  status: 'valid' | 'missing' | 'invalid';
  error: string | null;
  manifestJson: Record<string, any>;
};
type OperationSnapshot = {
  mode: 'restore-existing' | 'delete-created-installation';
  installation?: Record<string, any>;
  runtimeAllocations?: Record<string, any>[];
  routeBindings?: Record<string, any>[];
};
type WorkerConfig = {
  dockerNetwork: string;
  tempRoot: string;
  localSourceRoot: string | null;
  backendPortRange: [number, number];
  frontendPortRange: [number, number];
  internalSsoBaseUrl: string;
  defaultDatabaseUrl: string | null;
  jwtSecret: string | null;
  loginFrontendPort: number | null;
  osFrontendPort: number | null;
  serviceSessionCookieMaxAgeSeconds: number;
  serviceSessionCookieSecure: boolean;
};
type RuntimeComponentPlan = {
  component: 'frontend' | 'backend';
  containerName: string;
  runtimeName: string;
  internalPort: number;
  hostPort: number;
  healthPath: string;
  healthUrl: string;
  imageTag: string;
};
type MaterializedSource = {
  rootPath: string;
  tempDir: string;
  sourceType: 'local-git-tag' | 'gitea-tarball';
  sourceRef: string;
};

class GiteaHttpError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

const execFileAsync = promisify(execFile);

@Injectable()
export class ServiceMarketplaceService {
  constructor(
    private readonly prisma: CentralPrismaService,
    private readonly configService: ConfigService,
    private readonly osRegistryService: OsRegistryService,
  ) {}

  getMarketplaceContext() {
    const allowedEnvironments = this.resolveAllowedEnvironments();
    return {
      allowedEnvironments,
      defaultEnvironment: this.resolveDefaultEnvironment(allowedEnvironments),
    };
  }

  async listCatalogReleases() {
    const items = await this.prisma.serviceCatalogRelease.findMany({
      where: {
        isDeleted: false,
        deletedAt: null,
      },
      orderBy: [{ publishedAt: 'desc' }, { syncedAt: 'desc' }, { repoFullName: 'asc' }],
    });

    return items.map((item) => ({
      id: item.id,
      sourceProvider: item.sourceProvider,
      repoOwner: item.repoOwner,
      repoName: item.repoName,
      repoFullName: item.repoFullName,
      releaseTag: item.releaseTag,
      releaseName: item.releaseName,
      releaseBody: item.releaseBody,
      releasePageUrl: item.releasePageUrl,
      tarballUrl: item.tarballUrl,
      zipballUrl: item.zipballUrl,
      manifestPath: item.manifestPath,
      manifestStatus: item.manifestStatus,
      manifestError: item.manifestError,
      serviceSlug: item.serviceSlug,
      serviceKey: item.serviceKey,
      displayNameZh: item.displayNameZh,
      displayNameEn: item.displayNameEn,
      iconUrl: item.iconUrl,
      authMode: item.authMode,
      kind: item.kind,
      routeMode: item.routeMode,
      routeSlug: item.routeSlug,
      frontendImage: item.frontendImage,
      frontendInternalPort: item.frontendInternalPort,
      backendImage: item.backendImage,
      backendInternalPort: item.backendInternalPort,
      isPrerelease: item.isPrerelease,
      isDraft: item.isDraft,
      publishedAt: item.publishedAt,
      syncedAt: item.syncedAt,
      manifestJson: item.manifestJson,
    }));
  }

  async listInstallations() {
    const { allowedEnvironments } = this.getMarketplaceContext();
    const items = await this.prisma.serviceInstallation.findMany({
      where: {
        environmentCode: {
          in: allowedEnvironments,
        },
        isDeleted: false,
        deletedAt: null,
      },
      include: {
        catalogRelease: true,
        runtimeAllocations: {
          where: {
            isDeleted: false,
            deletedAt: null,
          },
          orderBy: [{ component: 'asc' }],
        },
        routeBindings: {
          where: {
            isDeleted: false,
            deletedAt: null,
          },
          orderBy: [{ createdAt: 'desc' }],
        },
        operations: {
          where: {
            isDeleted: false,
            deletedAt: null,
          },
          include: {
            logs: {
              where: {
                isDeleted: false,
                deletedAt: null,
              },
              orderBy: [{ logOrder: 'asc' }, { occurredAt: 'asc' }],
              take: 5,
            },
          },
          orderBy: [{ createdAt: 'desc' }],
          take: 1,
        },
      },
      orderBy: [{ environmentCode: 'asc' }, { updatedAt: 'desc' }],
    });

    return items.map((item) => ({
      id: item.id,
      environmentCode: item.environmentCode,
      serviceSlug: item.serviceSlug,
      appId: item.appId,
      serviceKey: item.serviceKey,
      desiredState: item.desiredState,
      installStatus: item.installStatus,
      plannedLaunchUrl: item.plannedLaunchUrl,
      installValues: item.installValues,
      notes: item.notes,
      lastError: item.lastError,
      updatedAt: item.updatedAt,
      catalogRelease: item.catalogRelease
        ? {
            id: item.catalogRelease.id,
            releaseTag: item.catalogRelease.releaseTag,
            releaseName: item.catalogRelease.releaseName,
            repoFullName: item.catalogRelease.repoFullName,
            displayNameZh: item.catalogRelease.displayNameZh,
            displayNameEn: item.catalogRelease.displayNameEn,
            manifestStatus: item.catalogRelease.manifestStatus,
          }
        : null,
      runtimeAllocations: item.runtimeAllocations.map((runtime) => ({
        id: runtime.id,
        component: runtime.component,
        runtimeName: runtime.runtimeName,
        containerName: runtime.containerName,
        internalPort: runtime.internalPort,
        hostPort: runtime.hostPort,
        healthUrl: runtime.healthUrl,
        healthStatus: runtime.healthStatus,
        runtimeMetadata: runtime.runtimeMetadata,
      })),
      routeBindings: item.routeBindings.map((binding) => ({
        id: binding.id,
        routeMode: binding.routeMode,
        routeHost: binding.routeHost,
        routePath: binding.routePath,
        publicUrl: binding.publicUrl,
        ingressProvider: binding.ingressProvider,
        isActive: binding.isActive,
        bindingMetadata: binding.bindingMetadata,
      })),
      latestOperation: item.operations[0] ? this.toOperationSummary(item.operations[0]) : null,
    }));
  }

  async listOperations() {
    const items = await this.prisma.serviceInstallOperation.findMany({
      where: {
        isDeleted: false,
        deletedAt: null,
      },
      include: {
        installation: {
          select: {
            id: true,
            environmentCode: true,
            serviceSlug: true,
            appId: true,
          },
        },
        logs: {
          where: {
            isDeleted: false,
            deletedAt: null,
          },
          orderBy: [{ logOrder: 'asc' }, { occurredAt: 'asc' }],
          take: 12,
        },
      },
      orderBy: [{ createdAt: 'desc' }],
    });

    return items.map((item) => this.toOperationSummary(item, true));
  }

  async getLatestOperationForInstallation(installationId: string) {
    const normalizedInstallationId = this.optionalString(installationId);
    if (!normalizedInstallationId) {
      throw new BadRequestException('installationId is required');
    }

    const item = await this.prisma.serviceInstallOperation.findFirst({
      where: {
        installationId: normalizedInstallationId,
        isDeleted: false,
        deletedAt: null,
      },
      include: {
        installation: {
          select: {
            id: true,
            environmentCode: true,
            serviceSlug: true,
            appId: true,
          },
        },
        logs: {
          where: {
            isDeleted: false,
            deletedAt: null,
          },
          orderBy: [{ logOrder: 'asc' }, { occurredAt: 'asc' }],
          take: 200,
        },
      },
      orderBy: [{ createdAt: 'desc' }],
    });

    if (!item) {
      throw new NotFoundException(`No operation found for installation: ${normalizedInstallationId}`);
    }
    this.assertEnvironmentAllowed(
      item.installation?.environmentCode,
      `Operation access denied for installation: ${normalizedInstallationId}`,
    );

    return this.toOperationSummary(item, true);
  }

  async syncCatalog(input: Record<string, any>, actorClaims: UserClaims) {
    const actorId = await this.resolveActorCentralUserId(actorClaims);
    const prepared = this.prepareSyncInput(input);
    const repos = prepared.repoNames.length
      ? prepared.repoNames.map((repoName) => ({
          owner: prepared.repoOwner,
          name: repoName,
          fullName: `${prepared.repoOwner}/${repoName}`,
        }))
      : await this.fetchOrgRepos(prepared.repoOwner);

    const report = {
      repoOwner: prepared.repoOwner,
      manifestPath: prepared.manifestPath,
      repoCount: repos.length,
      syncedReleaseCount: 0,
      repos: [] as Array<Record<string, any>>,
      failures: [] as Array<Record<string, any>>,
    };

    for (const repo of repos) {
      try {
        const releases = await this.fetchRepoReleases(repo.owner, repo.name, prepared.limitPerRepo);
        let syncedForRepo = 0;

        for (const release of releases) {
          if (!prepared.includePrerelease && release.isPrerelease) {
            continue;
          }

          const parsedManifest = await this.fetchReleaseManifest(
            repo.owner,
            repo.name,
            prepared.manifestPath,
            release.releaseTag,
          );

          await this.upsertCatalogRelease(repo, release, parsedManifest, prepared.manifestPath, actorId);
          syncedForRepo += 1;
          report.syncedReleaseCount += 1;
        }

        report.repos.push({
          repoFullName: repo.fullName,
          syncedReleaseCount: syncedForRepo,
        });
      } catch (error: any) {
        report.failures.push({
          repoFullName: repo.fullName,
          message: error?.message || 'sync failed',
        });
      }
    }

    return report;
  }

  async createInstallationPlan(input: Record<string, any>, actorClaims: UserClaims) {
    const actorId = await this.resolveActorCentralUserId(actorClaims);
    const prepared = this.prepareInstallationPlanInput(input);

    const release = await this.prisma.serviceCatalogRelease.findFirst({
      where: {
        id: prepared.catalogReleaseId,
        isDeleted: false,
        deletedAt: null,
      },
    });

    if (!release) {
      throw new NotFoundException(`Catalog release not found: ${prepared.catalogReleaseId}`);
    }
    if (release.manifestStatus !== 'valid') {
      throw new BadRequestException('Only catalog releases with a valid manifest can be drafted');
    }

    const manifest = this.readObject(release.manifestJson);
    const serviceSlug = this.normalizeSlug(release.serviceSlug || release.repoName);
    const appId = this.optionalString(prepared.appId) || serviceSlug;
    const serviceKey =
      this.optionalString(prepared.serviceKey) ||
      this.optionalString(release.serviceKey) ||
      serviceSlug;
    const routeMode = this.normalizeChoice(
      prepared.routeMode,
      this.normalizeChoice(release.routeMode, this.deriveRouteMode(release)),
    );
    const plannedLaunchUrl =
      this.optionalString(prepared.plannedLaunchUrl) ||
      this.derivePlannedLaunchUrl(prepared.environmentCode, release, routeMode);
    const installValues = this.mergeInstallValues(prepared.installValues, manifest);
    const existingBefore = await this.prisma.serviceInstallation.findFirst({
      where: {
        environmentCode: prepared.environmentCode,
        serviceSlug,
        isDeleted: false,
        deletedAt: null,
      },
      include: {
        runtimeAllocations: {
          where: {
            isDeleted: false,
            deletedAt: null,
          },
          orderBy: [{ component: 'asc' }],
        },
        routeBindings: {
          where: {
            isDeleted: false,
            deletedAt: null,
          },
          orderBy: [{ createdAt: 'asc' }],
        },
      },
      orderBy: [{ createdAt: 'desc' }],
    });

    const rollbackPlan = this.buildRollbackPlan(existingBefore);
    const operation = await this.prisma.serviceInstallOperation.create({
      data: {
        installationId: existingBefore?.id || null,
        operationType: 'draft-plan',
        status: 'running',
        progressPercent: 5,
        currentStep: 'validating-release',
        startedAt: new Date(),
        rollbackStatus: 'ready',
        rollbackPlan,
        metadata: {
          environmentCode: prepared.environmentCode,
          catalogReleaseId: prepared.catalogReleaseId,
          serviceSlug,
          plannedLaunchUrl,
          routeMode,
        },
        createdBy: actorId,
        updatedBy: actorId,
      },
    });

    let logOrder = 1;
    await this.appendOperationLog(
      operation.id,
      logOrder++,
      'info',
      'validate-release',
      `Validated catalog release ${release.releaseTag} for ${serviceSlug}`,
      {
        catalogReleaseId: release.id,
        manifestStatus: release.manifestStatus,
      },
      actorId,
    );
    await this.prisma.serviceInstallOperation.update({
      where: { id: operation.id },
      data: {
        progressPercent: 20,
        currentStep: 'preparing-draft',
        updatedBy: actorId,
        updatedAt: new Date(),
      },
    });

    try {
      const item = await this.prisma.$transaction(async (tx) => {
        let installation = existingBefore
          ? await tx.serviceInstallation.update({
              where: { id: existingBefore.id },
              data: {
                appId,
                serviceKey,
                catalogReleaseId: release.id,
                desiredState: 'installed',
                installStatus: 'draft',
                plannedLaunchUrl,
                installValues,
                notes: this.optionalString(prepared.notes),
                lastError: null,
                updatedBy: actorId,
                updatedAt: new Date(),
              },
            })
          : await tx.serviceInstallation.create({
              data: {
                environmentCode: prepared.environmentCode,
                serviceSlug,
                appId,
                serviceKey,
                catalogReleaseId: release.id,
                desiredState: 'installed',
                installStatus: 'draft',
                plannedLaunchUrl,
                installValues,
                notes: this.optionalString(prepared.notes),
                createdBy: actorId,
                updatedBy: actorId,
              },
            });

        await tx.serviceRuntimeAllocation.updateMany({
          where: {
            installationId: installation.id,
            isDeleted: false,
            deletedAt: null,
          },
          data: {
            updatedBy: actorId,
            updatedAt: new Date(),
            deletedBy: actorId,
            deletedAt: new Date(),
            isDeleted: true,
          },
        });

        await tx.serviceRouteBinding.updateMany({
          where: {
            installationId: installation.id,
            isDeleted: false,
            deletedAt: null,
          },
          data: {
            updatedBy: actorId,
            updatedAt: new Date(),
            deletedBy: actorId,
            deletedAt: new Date(),
            isDeleted: true,
          },
        });

        for (const runtime of this.buildRuntimeDrafts(
          installation.id,
          prepared.environmentCode,
          serviceSlug,
          release,
          manifest,
        )) {
          await tx.serviceRuntimeAllocation.create({
            data: {
              installationId: runtime.installationId,
              component: runtime.component,
              runtimeName: runtime.runtimeName,
              containerName: runtime.containerName,
              internalPort: runtime.internalPort,
              hostPort: runtime.hostPort,
              healthUrl: runtime.healthUrl,
              healthStatus: runtime.healthStatus,
              runtimeMetadata: runtime.runtimeMetadata,
              createdBy: actorId,
              updatedBy: actorId,
            },
          });
        }

        const routeBinding = this.buildRouteBindingDraft(
          installation.id,
          plannedLaunchUrl,
          routeMode,
          this.normalizeChoice(release.routeSlug, serviceSlug),
        );
        if (routeBinding) {
          await tx.serviceRouteBinding.create({
            data: {
              installationId: routeBinding.installationId,
              routeMode: routeBinding.routeMode,
              routeHost: routeBinding.routeHost,
              routePath: routeBinding.routePath,
              publicUrl: routeBinding.publicUrl,
              ingressProvider: routeBinding.ingressProvider,
              bindingMetadata: routeBinding.bindingMetadata,
              isActive: routeBinding.isActive,
              createdBy: actorId,
              updatedBy: actorId,
            },
          });
        }

        return tx.serviceInstallation.findUnique({
          where: { id: installation.id },
          include: {
            catalogRelease: true,
            runtimeAllocations: {
              where: {
                isDeleted: false,
                deletedAt: null,
              },
              orderBy: [{ component: 'asc' }],
            },
            routeBindings: {
              where: {
                isDeleted: false,
                deletedAt: null,
              },
              orderBy: [{ createdAt: 'desc' }],
            },
          },
        });
      });

      if (!item) {
        throw new NotFoundException('Installation plan not found after save');
      }

      await this.appendOperationLog(
        operation.id,
        logOrder++,
        'info',
        'prepare-runtime',
        `Prepared ${item.runtimeAllocations.length} runtime allocation(s) and ${item.routeBindings.length} route binding(s)`,
        {
          runtimeCount: item.runtimeAllocations.length,
          routeCount: item.routeBindings.length,
        },
        actorId,
      );

      await this.prisma.serviceInstallOperation.update({
        where: { id: operation.id },
        data: {
          installationId: item.id,
          status: 'completed',
          progressPercent: 100,
          currentStep: 'draft-ready',
          finishedAt: new Date(),
          metadata: this.mergeJson(operation.metadata, {
            installationId: item.id,
            runtimeCount: item.runtimeAllocations.length,
            routeCount: item.routeBindings.length,
          }),
          updatedBy: actorId,
          updatedAt: new Date(),
        },
      });

      return {
        ...this.toInstallationSummary(item),
        latestOperation: await this.fetchOperationSummary(operation.id),
      };
    } catch (error: any) {
      await this.appendOperationLog(
        operation.id,
        logOrder++,
        'error',
        'draft-plan',
        error?.message || 'Draft install failed',
        {
          stack: this.optionalString(error?.stack),
        },
        actorId,
      );

      await this.prisma.serviceInstallOperation.update({
        where: { id: operation.id },
        data: {
          status: 'failed',
          progressPercent: 100,
          currentStep: 'failed',
          finishedAt: new Date(),
          errorCode: 'DRAFT_PLAN_FAILED',
          errorMessage: error?.message || 'Draft install failed',
          recoveryHint:
            'Review the operation log, fix the release manifest or runtime config, then retry. Existing installation data remains unchanged.',
          updatedBy: actorId,
          updatedAt: new Date(),
        },
      });

      throw error;
    }
  }

  async applyInstallation(
    installationId: string,
    input: Record<string, any>,
    actorClaims: UserClaims,
  ) {
    const actorId = await this.resolveActorCentralUserId(actorClaims);
    const normalizedInstallationId = this.requireString(installationId, 'installationId');
    const registryPayload = this.readObject(input?.registryPayload);
    const installation = await this.prisma.serviceInstallation.findUnique({
      where: { id: normalizedInstallationId },
      include: {
        catalogRelease: true,
        runtimeAllocations: {
          where: {
            isDeleted: false,
            deletedAt: null,
          },
          orderBy: [{ component: 'asc' }],
        },
        routeBindings: {
          where: {
            isDeleted: false,
            deletedAt: null,
          },
          orderBy: [{ createdAt: 'asc' }],
        },
      },
    });

    if (!installation || installation.isDeleted || installation.deletedAt !== null) {
      throw new NotFoundException(`Installation not found: ${normalizedInstallationId}`);
    }
    this.assertEnvironmentAllowed(
      installation.environmentCode,
      `Installation environment ${installation.environmentCode} is not enabled on this marketplace runtime`,
    );
    if (!installation.catalogRelease) {
      throw new BadRequestException('Installation is missing catalog release metadata');
    }
    if (installation.catalogRelease.manifestStatus !== 'valid') {
      throw new BadRequestException('Only valid manifest releases can be applied');
    }

    const manifest = this.readObject(installation.catalogRelease.manifestJson);
    const workerConfig = this.getWorkerConfig();
    const rollbackSource = await this.prisma.serviceInstallOperation.findFirst({
      where: {
        installationId: normalizedInstallationId,
        isDeleted: false,
        deletedAt: null,
        rollbackStatus: 'ready',
      },
      orderBy: [{ createdAt: 'desc' }],
    });
    const rollbackPlan = rollbackSource
      ? this.readRollbackPlan(rollbackSource.rollbackPlan)
      : this.buildRollbackPlan(installation);
    const operation = await this.prisma.serviceInstallOperation.create({
      data: {
        installationId: normalizedInstallationId,
        operationType: 'apply-installation',
        status: 'running',
        progressPercent: 5,
        currentStep: 'preparing-runtime',
        startedAt: new Date(),
        rollbackStatus: 'ready',
        rollbackPlan,
        metadata: {
          installationId: normalizedInstallationId,
          appId: installation.appId,
          environmentCode: installation.environmentCode,
          serviceSlug: installation.serviceSlug,
          catalogReleaseId: installation.catalogReleaseId,
          releaseTag: installation.catalogRelease.releaseTag,
        },
        createdBy: actorId,
        updatedBy: actorId,
      },
    });

    let logOrder = 1;
    let source: MaterializedSource | null = null;
    const startedContainers: string[] = [];
    const builtImages: string[] = [];

    await this.appendOperationLog(
      operation.id,
      logOrder++,
      'info',
      'load-installation',
      `Loaded installation ${normalizedInstallationId} for apply`,
      {
        environmentCode: installation.environmentCode,
        serviceSlug: installation.serviceSlug,
        releaseTag: installation.catalogRelease.releaseTag,
      },
      actorId,
    );

    try {
      await this.updateOperationProgress(operation.id, 12, 'resolving-release-source', actorId);
      source = await this.materializeReleaseSource(installation.catalogRelease, operation.id, logOrder, actorId);
      logOrder += 1;

      const componentDrafts =
        installation.runtimeAllocations.length > 0
          ? installation.runtimeAllocations
          : this.buildRuntimeDrafts(
              installation.id,
              installation.environmentCode,
              installation.serviceSlug,
              installation.catalogRelease,
              manifest,
            );
      const componentPlans = await this.buildRuntimeComponentPlans(
        installation,
        componentDrafts,
        manifest,
        workerConfig,
      );
      if (componentPlans.length === 0) {
        throw new BadRequestException('Release manifest does not define any deployable frontend/backend runtime');
      }
      const envMapByComponent = this.buildComponentEnvMaps(
        installation,
        installation.catalogRelease,
        manifest,
        componentPlans,
        workerConfig,
      );
      this.validateManifestEnvSchema(manifest, envMapByComponent);

      await this.appendOperationLog(
        operation.id,
        logOrder++,
        'info',
        'allocate-runtime',
        `Allocated ${componentPlans.length} runtime component(s)`,
        {
          components: componentPlans.map((plan) => ({
            component: plan.component,
            containerName: plan.containerName,
            hostPort: plan.hostPort,
            internalPort: plan.internalPort,
          })),
        },
        actorId,
      );

      await this.updateOperationProgress(operation.id, 28, 'building-images', actorId);
      for (const [index, plan] of componentPlans.entries()) {
        const componentRoot = path.join(source.rootPath, plan.component);
        await this.assertComponentSource(componentRoot, plan.component);
        await this.updateOperationProgress(
          operation.id,
          28 + Math.min(16, Math.round((index / Math.max(componentPlans.length, 1)) * 16)),
          `building-${plan.component}-image`,
          actorId,
        );
        await this.appendOperationLog(
          operation.id,
          logOrder++,
          'info',
          'build-image',
          `Building ${plan.component} image ${plan.imageTag}`,
          {
            component: plan.component,
            imageTag: plan.imageTag,
          },
          actorId,
        );
        const buildResult = await this.runDockerCommandWithProgress(
          [
            'build',
            '--label',
            `theone.marketplace.installation=${installation.id}`,
            '--label',
            `theone.marketplace.component=${plan.component}`,
            '-t',
            plan.imageTag,
            componentRoot,
          ],
          operation.id,
          logOrder,
          'docker-build',
          actorId,
          undefined,
          30 * 60 * 1000,
        );
        logOrder = buildResult.logOrder;
        builtImages.push(plan.imageTag);
      }

      await this.updateOperationProgress(operation.id, 56, 'replacing-containers', actorId);
      for (const plan of componentPlans) {
        await this.removeContainerIfExists(plan.containerName);
      }

      await this.updateOperationProgress(operation.id, 70, 'starting-runtime', actorId);
      for (const component of ['backend', 'frontend'] as const) {
        const plan = componentPlans.find((item) => item.component === component);
        if (!plan) continue;
        const envMap = envMapByComponent[component] || {};
        await this.updateOperationProgress(
          operation.id,
          component === 'backend' ? 70 : 76,
          `starting-${plan.component}-runtime`,
          actorId,
        );
        await this.appendOperationLog(
          operation.id,
          logOrder++,
          'info',
          'start-container',
          `Starting ${plan.component} container ${plan.containerName}`,
          {
            component: plan.component,
            containerName: plan.containerName,
            hostPort: plan.hostPort,
            internalPort: plan.internalPort,
          },
          actorId,
        );
        await this.runContainer(plan, envMap, workerConfig, installation);
        startedContainers.push(plan.containerName);
      }

      await this.updateOperationProgress(operation.id, 82, 'health-checking', actorId);
      for (const plan of componentPlans) {
        await this.updateOperationProgress(
          operation.id,
          plan.component === 'backend' ? 82 : 87,
          `smoke-testing-${plan.component}`,
          actorId,
        );
        const healthResult = await this.waitForHealthWithLogs(
          plan,
          operation.id,
          logOrder,
          actorId,
          90_000,
          2_500,
        );
        logOrder = healthResult.logOrder;
        const health = healthResult.health;
        if (!health.ok) {
          const containerLog = await this.fetchContainerLogs(plan.containerName);
          await this.appendOperationLog(
            operation.id,
            logOrder++,
            'error',
            'health-check',
            `Health check failed for ${plan.component}`,
            {
              component: plan.component,
              healthUrl: plan.healthUrl,
              containerLogs: containerLog,
            },
            actorId,
          );
          throw new InternalServerErrorException(
            `Health check failed for ${plan.component}: ${health.statusCode || health.error || 'unknown error'}`,
          );
        }

        await this.appendOperationLog(
          operation.id,
          logOrder++,
          'info',
          'health-check',
          `Health check passed for ${plan.component}`,
          {
            component: plan.component,
            healthUrl: plan.healthUrl,
          },
          actorId,
        );
      }

      const frontendPlan = componentPlans.find((item) => item.component === 'frontend') || null;
      const actualLaunchUrl = frontendPlan
        ? this.buildPortLaunchUrl(installation.environmentCode, frontendPlan.hostPort)
        : installation.plannedLaunchUrl;
      const normalizedRegistryPayload = this.normalizeRegistryPayload(
        installation,
        installation.catalogRelease,
        registryPayload,
        actualLaunchUrl,
      );
      const routeBinding = this.buildRouteBindingDraft(
        installation.id,
        actualLaunchUrl,
        'port',
        this.normalizeChoice(installation.catalogRelease.routeSlug, installation.serviceSlug),
      );

      await this.updateOperationProgress(operation.id, 92, 'saving-installation', actorId);
      await this.appendOperationLog(
        operation.id,
        logOrder++,
        'info',
        'publish-registry',
        'Saving runtime state and publishing the OS entry',
        {
          appId: installation.appId,
          serviceKey: normalizedRegistryPayload.serviceKey,
          launchUrl: actualLaunchUrl,
        },
        actorId,
      );
      await this.prisma.$transaction(async (tx) => {
        for (const plan of componentPlans) {
          const draft = componentDrafts.find((item: any) => String(item.component || '') === plan.component);
          const runtimeMetadata = this.mergeJson(draft?.runtimeMetadata, {
            imageTag: plan.imageTag,
            healthPath: plan.healthPath,
            deployment: {
              managedBy: 'service-marketplace',
              sourceType: source?.sourceType || 'unknown',
              sourceRef: source?.sourceRef || null,
              dockerNetwork: workerConfig.dockerNetwork,
              releaseTag: installation.catalogRelease?.releaseTag || null,
              repoFullName: installation.catalogRelease?.repoFullName || null,
              component: plan.component,
              containerName: plan.containerName,
              hostPort: plan.hostPort,
              internalPort: plan.internalPort,
              healthUrl: plan.healthUrl,
              imageTag: plan.imageTag,
            },
          });

          if (draft?.id) {
            await tx.serviceRuntimeAllocation.update({
              where: { id: draft.id },
              data: {
                runtimeName: plan.runtimeName,
                containerName: plan.containerName,
                internalPort: plan.internalPort,
                hostPort: plan.hostPort,
                healthUrl: plan.healthUrl,
                healthStatus: 'healthy',
                runtimeMetadata,
                updatedBy: actorId,
                updatedAt: new Date(),
              },
            });
          } else {
            await tx.serviceRuntimeAllocation.create({
              data: {
                installationId: installation.id,
                component: plan.component,
                runtimeName: plan.runtimeName,
                containerName: plan.containerName,
                internalPort: plan.internalPort,
                hostPort: plan.hostPort,
                healthUrl: plan.healthUrl,
                healthStatus: 'healthy',
                runtimeMetadata,
                createdBy: actorId,
                updatedBy: actorId,
              },
            });
          }
        }

        if (routeBinding) {
          const existingBinding = installation.routeBindings[0];
          if (existingBinding?.id) {
            await tx.serviceRouteBinding.update({
              where: { id: existingBinding.id },
              data: {
                routeMode: routeBinding.routeMode,
                routeHost: routeBinding.routeHost,
                routePath: routeBinding.routePath,
                publicUrl: routeBinding.publicUrl,
                ingressProvider: routeBinding.ingressProvider,
                bindingMetadata: routeBinding.bindingMetadata,
                isActive: true,
                updatedBy: actorId,
                updatedAt: new Date(),
              },
            });
          } else {
            await tx.serviceRouteBinding.create({
              data: {
                installationId: installation.id,
                routeMode: routeBinding.routeMode,
                routeHost: routeBinding.routeHost,
                routePath: routeBinding.routePath,
                publicUrl: routeBinding.publicUrl,
                ingressProvider: routeBinding.ingressProvider,
                bindingMetadata: routeBinding.bindingMetadata,
                isActive: true,
                createdBy: actorId,
                updatedBy: actorId,
              },
            });
          }
        }

        await tx.serviceInstallation.update({
          where: { id: installation.id },
          data: {
            desiredState: 'installed',
            installStatus: 'installed',
            plannedLaunchUrl: actualLaunchUrl,
            lastError: null,
            updatedBy: actorId,
            updatedAt: new Date(),
          },
        });
      });

      const existingRegistry = installation.appId
        ? await this.prisma.osServiceRegistry.findUnique({
            where: {
              environmentCode_appId: {
                environmentCode: installation.environmentCode,
                appId: installation.appId,
              },
            },
          })
        : null;
      if (existingRegistry && !existingRegistry.isDeleted && existingRegistry.deletedAt === null) {
        await this.osRegistryService.updateAdminService(
          installation.appId || installation.serviceSlug,
          normalizedRegistryPayload,
          actorClaims,
        );
      } else {
        await this.osRegistryService.createAdminService(normalizedRegistryPayload, actorClaims);
      }

      await this.appendOperationLog(
        operation.id,
        logOrder++,
        'info',
        'apply-complete',
        `Installed ${installation.serviceSlug} and published ${actualLaunchUrl || '-'}`,
        {
          launchUrl: actualLaunchUrl,
          appId: installation.appId,
          componentCount: componentPlans.length,
        },
        actorId,
      );

      await this.prisma.serviceInstallOperation.update({
        where: { id: operation.id },
        data: {
          status: 'completed',
          progressPercent: 100,
          currentStep: 'apply-complete',
          finishedAt: new Date(),
          metadata: this.mergeJson(operation.metadata, {
            launchUrl: actualLaunchUrl,
            componentCount: componentPlans.length,
            sourceType: source?.sourceType || null,
            sourceRef: source?.sourceRef || null,
          }),
          updatedBy: actorId,
          updatedAt: new Date(),
        },
      });

      const updated = await this.prisma.serviceInstallation.findUnique({
        where: { id: installation.id },
        include: {
          catalogRelease: true,
          runtimeAllocations: {
            where: {
              isDeleted: false,
              deletedAt: null,
            },
            orderBy: [{ component: 'asc' }],
          },
          routeBindings: {
            where: {
              isDeleted: false,
              deletedAt: null,
            },
            orderBy: [{ createdAt: 'desc' }],
          },
        },
      });

      return {
        ...this.toInstallationSummary(updated),
        latestOperation: await this.fetchOperationSummary(operation.id),
      };
    } catch (error: any) {
      const rollbackResult = await this.tryRollbackApplyFailure(
        rollbackPlan,
        installation,
        actorClaims,
        operation.id,
        logOrder,
      );
      logOrder = rollbackResult.logOrder;

      if (!rollbackResult.recovered) {
        for (const containerName of startedContainers) {
          await this.removeContainerIfExists(containerName).catch(() => undefined);
        }
        for (const imageTag of builtImages) {
          await this.runDockerCommand(['image', 'rm', '-f', imageTag], undefined, 90_000).catch(
            () => undefined,
          );
        }
      }

      await this.prisma.serviceInstallation.update({
        where: { id: installation.id },
        data: {
          installStatus: 'failed',
          lastError: error?.message || 'Apply installation failed',
          updatedBy: actorId,
          updatedAt: new Date(),
        },
      });

      await this.appendOperationLog(
        operation.id,
        logOrder++,
        'error',
        'apply-installation',
        error?.message || 'Apply installation failed',
        {
          stack: this.optionalString(error?.stack),
          rollbackAttempted: rollbackResult.attempted,
          rollbackRecovered: rollbackResult.recovered,
        },
        actorId,
      );

      await this.prisma.serviceInstallOperation.update({
        where: { id: operation.id },
        data: {
          status: 'failed',
          progressPercent: 100,
          currentStep: 'apply-failed',
          finishedAt: new Date(),
          errorCode: 'APPLY_INSTALLATION_FAILED',
          errorMessage: error?.message || 'Apply installation failed',
          recoveryHint: rollbackResult.recovered
            ? 'The previous runtime was restored automatically. Review the operation log, fix the release, and retry.'
            : 'Review the operation log, container logs, and runtime config. If the service was partially replaced, use Recover or retry Install after fixing the issue.',
          updatedBy: actorId,
          updatedAt: new Date(),
        },
      });

      throw error;
    } finally {
      await this.cleanupMaterializedSource(source);
    }
  }

  async rollbackLatestOperation(installationId: string, actorClaims: UserClaims) {
    const actorId = await this.resolveActorCentralUserId(actorClaims);
    const normalizedInstallationId = this.requireString(installationId, 'installationId');
    const installation = await this.prisma.serviceInstallation.findUnique({
      where: { id: normalizedInstallationId },
      select: {
        id: true,
        environmentCode: true,
        isDeleted: true,
      },
    });
    if (!installation || installation.isDeleted) {
      throw new NotFoundException(`Installation not found: ${normalizedInstallationId}`);
    }
    this.assertEnvironmentAllowed(
      installation.environmentCode,
      `Installation environment ${installation.environmentCode} is not enabled on this marketplace runtime`,
    );
    const sourceOperation = await this.prisma.serviceInstallOperation.findFirst({
      where: {
        installationId: normalizedInstallationId,
        isDeleted: false,
        deletedAt: null,
        rollbackStatus: 'ready',
      },
      orderBy: [{ createdAt: 'desc' }],
    });

    if (!sourceOperation) {
      throw new NotFoundException('No rollback-ready operation found for this installation');
    }

    const rollbackPlan = this.readRollbackPlan(sourceOperation.rollbackPlan);
    const rollbackOp = await this.prisma.serviceInstallOperation.create({
      data: {
        installationId: normalizedInstallationId,
        operationType: 'rollback-draft',
        status: 'running',
        progressPercent: 5,
        currentStep: 'loading-rollback-plan',
        startedAt: new Date(),
        rollbackStatus: 'not_required',
        rollbackPlan: {},
        metadata: {
          sourceOperationId: sourceOperation.id,
          sourceOperationType: sourceOperation.operationType,
        },
        createdBy: actorId,
        updatedBy: actorId,
      },
    });

    let logOrder = 1;
    await this.appendOperationLog(
      rollbackOp.id,
      logOrder++,
      'info',
      'load-rollback-plan',
      `Loaded rollback plan from operation ${sourceOperation.id}`,
      {
        mode: rollbackPlan.mode,
        },
        actorId,
      );
      await this.prisma.serviceInstallOperation.update({
        where: { id: rollbackOp.id },
        data: {
          progressPercent: 20,
          currentStep: 'applying-rollback-plan',
          updatedBy: actorId,
          updatedAt: new Date(),
        },
      });

      try {
        const item = await this.prisma.$transaction(async (tx) => {
        const installation = await tx.serviceInstallation.findUnique({
          where: { id: normalizedInstallationId },
          include: {
            catalogRelease: true,
            runtimeAllocations: {
              where: {
                isDeleted: false,
                deletedAt: null,
              },
            },
            routeBindings: {
              where: {
                isDeleted: false,
                deletedAt: null,
              },
            },
          },
        });

        if (!installation) {
          throw new NotFoundException(`Installation not found: ${normalizedInstallationId}`);
        }

        await tx.serviceRuntimeAllocation.updateMany({
          where: {
            installationId: normalizedInstallationId,
            isDeleted: false,
            deletedAt: null,
          },
          data: {
            updatedBy: actorId,
            updatedAt: new Date(),
            deletedBy: actorId,
            deletedAt: new Date(),
            isDeleted: true,
          },
        });

        await tx.serviceRouteBinding.updateMany({
          where: {
            installationId: normalizedInstallationId,
            isDeleted: false,
            deletedAt: null,
          },
          data: {
            updatedBy: actorId,
            updatedAt: new Date(),
            deletedBy: actorId,
            deletedAt: new Date(),
            isDeleted: true,
          },
        });

        if (rollbackPlan.mode === 'restore-existing' && rollbackPlan.installation) {
          await tx.serviceInstallation.update({
            where: { id: normalizedInstallationId },
            data: {
              appId: rollbackPlan.installation.appId,
              serviceKey: rollbackPlan.installation.serviceKey,
              catalogReleaseId: rollbackPlan.installation.catalogReleaseId,
              desiredState: rollbackPlan.installation.desiredState || 'installed',
              installStatus: rollbackPlan.installation.installStatus || 'draft',
              plannedLaunchUrl: rollbackPlan.installation.plannedLaunchUrl,
              installValues: rollbackPlan.installation.installValues || {},
              notes: rollbackPlan.installation.notes || null,
              lastError: rollbackPlan.installation.lastError || null,
              deletedAt: null,
              deletedBy: null,
              isDeleted: false,
              updatedBy: actorId,
              updatedAt: new Date(),
            },
          });

          for (const runtime of rollbackPlan.runtimeAllocations || []) {
            await tx.serviceRuntimeAllocation.create({
              data: {
                installationId: normalizedInstallationId,
                component: runtime.component,
                runtimeName: runtime.runtimeName,
                containerName: runtime.containerName,
                internalPort: runtime.internalPort,
                hostPort: runtime.hostPort,
                healthUrl: runtime.healthUrl,
                healthStatus: runtime.healthStatus || 'unknown',
                runtimeMetadata: runtime.runtimeMetadata || {},
                createdBy: actorId,
                updatedBy: actorId,
              },
            });
          }

          for (const binding of rollbackPlan.routeBindings || []) {
            await tx.serviceRouteBinding.create({
              data: {
                installationId: normalizedInstallationId,
                routeMode: binding.routeMode || 'port',
                routeHost: binding.routeHost,
                routePath: binding.routePath,
                publicUrl: binding.publicUrl,
                ingressProvider: binding.ingressProvider,
                bindingMetadata: binding.bindingMetadata || {},
                isActive: binding.isActive !== false,
                createdBy: actorId,
                updatedBy: actorId,
              },
            });
          }
        } else if (rollbackPlan.mode === 'delete-created-installation') {
          await tx.serviceInstallation.update({
            where: { id: normalizedInstallationId },
            data: {
              installStatus: 'rolled-back',
              deletedBy: actorId,
              deletedAt: new Date(),
              isDeleted: true,
              updatedBy: actorId,
              updatedAt: new Date(),
            },
          });
        } else {
          throw new BadRequestException('Unsupported rollback plan');
        }

        await tx.serviceInstallOperation.update({
          where: { id: sourceOperation.id },
          data: {
            rollbackStatus: 'completed',
            rollbackCompletedAt: new Date(),
            updatedBy: actorId,
            updatedAt: new Date(),
          },
        });

        return tx.serviceInstallation.findUnique({
          where: { id: normalizedInstallationId },
          include: {
            catalogRelease: true,
            runtimeAllocations: {
              where: {
                isDeleted: false,
                deletedAt: null,
              },
              orderBy: [{ component: 'asc' }],
            },
            routeBindings: {
              where: {
                isDeleted: false,
                deletedAt: null,
              },
              orderBy: [{ createdAt: 'desc' }],
            },
          },
        });
      });

      await this.appendOperationLog(
        rollbackOp.id,
        logOrder++,
        'info',
        'rollback-complete',
        `Rollback completed using plan ${sourceOperation.id}`,
        {
          mode: rollbackPlan.mode,
        },
        actorId,
      );

      await this.prisma.serviceInstallOperation.update({
        where: { id: rollbackOp.id },
        data: {
          status: 'completed',
          progressPercent: 100,
          currentStep: 'rollback-complete',
          finishedAt: new Date(),
          updatedBy: actorId,
          updatedAt: new Date(),
        },
      });

      return item ? this.toInstallationSummary(item) : null;
    } catch (error: any) {
      await this.appendOperationLog(
        rollbackOp.id,
        logOrder++,
        'error',
        'rollback',
        error?.message || 'Rollback failed',
        {
          stack: this.optionalString(error?.stack),
        },
        actorId,
      );

      await this.prisma.serviceInstallOperation.update({
        where: { id: rollbackOp.id },
        data: {
          status: 'failed',
          progressPercent: 100,
          currentStep: 'rollback-failed',
          finishedAt: new Date(),
          errorCode: 'ROLLBACK_FAILED',
          errorMessage: error?.message || 'Rollback failed',
          recoveryHint:
            'Review the rollback log and previous rollback plan. If runtime or route data was only partially restored, rerun rollback after fixing the underlying issue.',
          updatedBy: actorId,
          updatedAt: new Date(),
        },
      });

      throw error;
    }
  }

  async deleteInstallation(installationId: string, actorClaims: UserClaims) {
    const actorId = await this.resolveActorCentralUserId(actorClaims);
    const normalizedInstallationId = this.requireString(installationId, 'installationId');
    const existing = await this.prisma.serviceInstallation.findUnique({
      where: { id: normalizedInstallationId },
      include: {
        catalogRelease: true,
        runtimeAllocations: {
          where: {
            isDeleted: false,
            deletedAt: null,
          },
          orderBy: [{ component: 'asc' }],
        },
        routeBindings: {
          where: {
            isDeleted: false,
            deletedAt: null,
          },
          orderBy: [{ createdAt: 'asc' }],
        },
      },
    });

    if (!existing || existing.isDeleted || existing.deletedAt !== null) {
      throw new NotFoundException(`Installation not found: ${normalizedInstallationId}`);
    }
    this.assertEnvironmentAllowed(
      existing.environmentCode,
      `Installation environment ${existing.environmentCode} is not enabled on this marketplace runtime`,
    );

    const operation = await this.prisma.serviceInstallOperation.create({
      data: {
        installationId: normalizedInstallationId,
        operationType: 'delete-installation',
        status: 'running',
        progressPercent: 5,
        currentStep: 'loading-installation',
        startedAt: new Date(),
        rollbackStatus: 'ready',
        rollbackPlan: this.buildRollbackPlan(existing),
        metadata: {
          installationId: normalizedInstallationId,
          environmentCode: existing.environmentCode,
          serviceSlug: existing.serviceSlug,
          appId: existing.appId,
        },
        createdBy: actorId,
        updatedBy: actorId,
      },
    });

    let logOrder = 1;
    await this.appendOperationLog(
      operation.id,
      logOrder++,
      'info',
      'load-installation',
      `Loaded installation ${normalizedInstallationId} for delete`,
      {
        appId: existing.appId,
        serviceSlug: existing.serviceSlug,
        environmentCode: existing.environmentCode,
      },
      actorId,
    );

    await this.prisma.serviceInstallOperation.update({
      where: { id: operation.id },
      data: {
        progressPercent: 20,
        currentStep: 'removing-runtime',
        updatedBy: actorId,
        updatedAt: new Date(),
      },
    });

    try {
      const removedContainers: string[] = [];
      const removedImages: string[] = [];
      for (const runtime of existing.runtimeAllocations) {
        const containerName = this.optionalString(runtime.containerName);
        if (containerName) {
          await this.appendOperationLog(
            operation.id,
            logOrder++,
            'info',
            'remove-runtime',
            `Removing container ${containerName}`,
            {
              component: runtime.component,
              containerName,
            },
            actorId,
          );
          await this.removeContainerIfExists(containerName);
          removedContainers.push(containerName);
          await this.appendOperationLog(
            operation.id,
            logOrder++,
            'info',
            'remove-runtime',
            `Removed container ${containerName}`,
            {
              component: runtime.component,
              containerName,
            },
            actorId,
          );
        }
      }

      await this.appendOperationLog(
        operation.id,
        logOrder++,
        'info',
        'remove-runtime',
        `Removed ${removedContainers.length} runtime container(s)`,
        {
          containers: removedContainers,
        },
        actorId,
      );

      await this.updateOperationProgress(operation.id, 52, 'removing-images', actorId);
      for (const runtime of existing.runtimeAllocations) {
        const metadata = this.readObject(runtime.runtimeMetadata);
        const imageTag =
          this.optionalString(metadata.imageTag) ||
          this.optionalString(this.readObject(metadata.deployment).imageTag);
        if (!imageTag || removedImages.includes(imageTag)) {
          continue;
        }

        try {
          await this.appendOperationLog(
            operation.id,
            logOrder++,
            'info',
            'remove-image',
            `Removing image ${imageTag}`,
            {
              component: runtime.component,
              imageTag,
            },
            actorId,
          );
          await this.runDockerCommand(['image', 'rm', '-f', imageTag], undefined, 90_000);
          removedImages.push(imageTag);
          await this.appendOperationLog(
            operation.id,
            logOrder++,
            'info',
            'remove-image',
            `Removed image ${imageTag}`,
            {
              component: runtime.component,
              imageTag,
            },
            actorId,
          );
        } catch (error) {
          await this.appendOperationLog(
            operation.id,
            logOrder++,
            'warn',
            'remove-image',
            `Failed to remove image ${imageTag}`,
            {
              component: runtime.component,
              imageTag,
              error: error?.message || 'image remove failed',
            },
            actorId,
          );
        }
      }

      await this.updateOperationProgress(operation.id, 72, 'removing-runtime-records', actorId);
      await this.appendOperationLog(
        operation.id,
        logOrder++,
        'info',
        'remove-records',
        'Removing runtime records, route bindings, and OS registry entry',
        {
          installationId: normalizedInstallationId,
          appId: existing.appId,
        },
        actorId,
      );
      const now = new Date();
      const result = await this.prisma.$transaction(async (tx) => {
        const registryEntry =
          existing.appId
            ? await tx.osServiceRegistry.findUnique({
                where: {
                  environmentCode_appId: {
                    environmentCode: existing.environmentCode,
                    appId: existing.appId,
                  },
                },
              })
            : null;

        await tx.serviceRuntimeAllocation.updateMany({
          where: {
            installationId: normalizedInstallationId,
            isDeleted: false,
            deletedAt: null,
          },
          data: {
            updatedBy: actorId,
            updatedAt: now,
            deletedBy: actorId,
            deletedAt: now,
            isDeleted: true,
          },
        });

        await tx.serviceRouteBinding.updateMany({
          where: {
            installationId: normalizedInstallationId,
            isDeleted: false,
            deletedAt: null,
          },
          data: {
            updatedBy: actorId,
            updatedAt: now,
            deletedBy: actorId,
            deletedAt: now,
            isDeleted: true,
          },
        });

        await tx.serviceInstallation.update({
          where: { id: normalizedInstallationId },
          data: {
            desiredState: 'removed',
            installStatus: 'removed',
            lastError: null,
            updatedBy: actorId,
            updatedAt: now,
            deletedBy: actorId,
            deletedAt: now,
            isDeleted: true,
          },
        });

        if (registryEntry && !registryEntry.isDeleted && registryEntry.deletedAt === null) {
          await tx.osServiceI18n.updateMany({
            where: {
              serviceId: registryEntry.id,
              isDeleted: false,
              deletedAt: null,
            },
            data: {
              updatedBy: actorId,
              updatedAt: now,
              deletedBy: actorId,
              deletedAt: now,
              isDeleted: true,
            },
          });

          await tx.osServiceRegistry.update({
            where: { id: registryEntry.id },
            data: {
              isEnabled: false,
              updatedBy: actorId,
              updatedAt: now,
              deletedBy: actorId,
              deletedAt: now,
              isDeleted: true,
            },
          });
        }

        return {
          id: normalizedInstallationId,
          appId: existing.appId,
          serviceSlug: existing.serviceSlug,
          environmentCode: existing.environmentCode,
          registryRemoved: Boolean(registryEntry && !registryEntry.isDeleted && registryEntry.deletedAt === null),
          runtimeCount: existing.runtimeAllocations.length,
          routeCount: existing.routeBindings.length,
          removedContainers,
          removedImages,
        };
      });

      await this.appendOperationLog(
        operation.id,
        logOrder++,
        'info',
        'delete-complete',
        `Removed installation ${normalizedInstallationId}${result.registryRemoved ? ' and its OS entry' : ''}`,
        {
          appId: result.appId,
          serviceSlug: result.serviceSlug,
          environmentCode: result.environmentCode,
          registryRemoved: result.registryRemoved,
          runtimeCount: result.runtimeCount,
          routeCount: result.routeCount,
          removedContainers: result.removedContainers,
          removedImages: result.removedImages,
        },
        actorId,
      );

      await this.prisma.serviceInstallOperation.update({
        where: { id: operation.id },
        data: {
          status: 'completed',
          progressPercent: 100,
          currentStep: 'delete-complete',
          finishedAt: new Date(),
          metadata: this.mergeJson(operation.metadata, result),
          updatedBy: actorId,
          updatedAt: new Date(),
        },
      });

      return {
        ...result,
        latestOperation: await this.fetchOperationSummary(operation.id),
      };
    } catch (error: any) {
      await this.appendOperationLog(
        operation.id,
        logOrder++,
        'error',
        'delete-installation',
        error?.message || 'Delete installation failed',
        {
          stack: this.optionalString(error?.stack),
        },
        actorId,
      );

      await this.prisma.serviceInstallOperation.update({
        where: { id: operation.id },
        data: {
          status: 'failed',
          progressPercent: 100,
          currentStep: 'delete-failed',
          finishedAt: new Date(),
          errorCode: 'DELETE_INSTALLATION_FAILED',
          errorMessage: error?.message || 'Delete installation failed',
          recoveryHint:
            'Review the delete operation log. If the OS entry or runtime records were only partially removed, retry delete or recover the service through the install wizard.',
          updatedBy: actorId,
          updatedAt: new Date(),
        },
      });

      throw error;
    }
  }

  private async fetchOrgRepos(repoOwner: string): Promise<GiteaRepo[]> {
    const items = await this.giteaGetJson<any[]>(
      `/api/v1/orgs/${encodeURIComponent(repoOwner)}/repos?limit=100&page=1`,
    );

    return (Array.isArray(items) ? items : [])
      .map((item) => ({
        owner: String(item?.owner?.login || repoOwner).trim() || repoOwner,
        name: String(item?.name || '').trim(),
        fullName: String(item?.full_name || '').trim(),
      }))
      .filter((item) => item.name)
      .map((item) => ({
        owner: item.owner,
        name: item.name,
        fullName: item.fullName || `${item.owner}/${item.name}`,
      }));
  }

  private async fetchRepoReleases(repoOwner: string, repoName: string, limitPerRepo: number) {
    const items = await this.giteaGetJson<any[]>(
      `/api/v1/repos/${encodeURIComponent(repoOwner)}/${encodeURIComponent(repoName)}/releases?limit=${limitPerRepo}&page=1`,
    );

    return (Array.isArray(items) ? items : [])
      .map((item) => ({
        releaseExternalId: item?.id != null ? String(item.id) : null,
        releaseTag: String(item?.tag_name || '').trim(),
        releaseName: this.optionalString(item?.name),
        releaseBody: this.optionalString(item?.body),
        releasePageUrl: this.optionalString(item?.html_url),
        releaseApiUrl: this.optionalString(item?.url),
        tarballUrl: this.optionalString(item?.tarball_url),
        zipballUrl: this.optionalString(item?.zipball_url),
        isPrerelease: !!item?.prerelease,
        isDraft: !!item?.draft,
        publishedAt: this.optionalDate(item?.published_at),
      }))
      .filter((item) => item.releaseTag);
  }

  private async fetchReleaseManifest(
    repoOwner: string,
    repoName: string,
    manifestPath: string,
    releaseTag: string,
  ): Promise<ParsedManifestResult> {
    try {
      const response = await this.giteaGetJson<any>(
        `/api/v1/repos/${encodeURIComponent(repoOwner)}/${encodeURIComponent(repoName)}/contents/${this.encodePath(manifestPath)}?ref=${encodeURIComponent(releaseTag)}`,
      );
      const content = String(response?.content || '').replace(/\n/g, '');
      if (!content) {
        return {
          status: 'invalid',
          error: 'manifest content is empty',
          manifestJson: {},
        };
      }

      const parsed = JSON.parse(Buffer.from(content, 'base64').toString('utf8'));
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return {
          status: 'invalid',
          error: 'manifest must be a JSON object',
          manifestJson: {},
        };
      }

      return {
        status: 'valid',
        error: null,
        manifestJson: parsed,
      };
    } catch (error: any) {
      if (error instanceof GiteaHttpError && error.statusCode === 404) {
        return {
          status: 'missing',
          error: 'manifest not found in tagged release',
          manifestJson: {},
        };
      }

      return {
        status: 'invalid',
        error: error?.message || 'manifest fetch failed',
        manifestJson: {},
      };
    }
  }

  private async upsertCatalogRelease(
    repo: GiteaRepo,
    release: Record<string, any>,
    parsedManifest: ParsedManifestResult,
    manifestPath: string,
    actorId: string | null,
  ) {
    const normalized = this.normalizeCatalogRelease(repo, release, parsedManifest, manifestPath);
    const existing = await this.prisma.serviceCatalogRelease.findFirst({
      where: {
        sourceProvider: normalized.sourceProvider,
        repoFullName: normalized.repoFullName,
        releaseTag: normalized.releaseTag,
        isDeleted: false,
        deletedAt: null,
      },
      select: { id: true },
    });

    if (existing?.id) {
      return this.prisma.serviceCatalogRelease.update({
        where: { id: existing.id },
        data: {
          ...normalized,
          updatedBy: actorId,
          updatedAt: new Date(),
        },
      });
    }

    return this.prisma.serviceCatalogRelease.create({
      data: {
        ...normalized,
        createdBy: actorId,
        updatedBy: actorId,
      },
    });
  }

  private async updateOperationProgress(
    operationId: string,
    progressPercent: number,
    currentStep: string,
    actorId: string | null,
  ) {
    await this.prisma.serviceInstallOperation.update({
      where: { id: operationId },
      data: {
        progressPercent,
        currentStep,
        updatedBy: actorId,
        updatedAt: new Date(),
      },
    });
  }

  private getWorkerConfig(): WorkerConfig {
    const backendPortRange = this.parsePortRange(
      this.configService.get<string>('MARKETPLACE_BACKEND_PORT_RANGE'),
      [31100, 31199],
    );
    const frontendPortRange = this.parsePortRange(
      this.configService.get<string>('MARKETPLACE_FRONTEND_PORT_RANGE'),
      [41100, 41199],
    );
    const loginBackendPort = this.optionalInteger(this.configService.get<string>('PORT')) || 39999;

    return {
      dockerNetwork:
        this.optionalString(this.configService.get<string>('MARKETPLACE_DOCKER_NETWORK')) || 'pms-net',
      tempRoot:
        this.optionalString(this.configService.get<string>('MARKETPLACE_TEMP_ROOT')) ||
        path.join(os.tmpdir(), 'theone-marketplace'),
      localSourceRoot:
        this.optionalString(this.configService.get<string>('MARKETPLACE_LOCAL_SOURCE_ROOT')) ||
        '/workspace/apps',
      backendPortRange,
      frontendPortRange,
      internalSsoBaseUrl:
        this.optionalString(this.configService.get<string>('MARKETPLACE_INTERNAL_SSO_BASE_URL')) ||
        `http://login-service-backend:${loginBackendPort}`,
      defaultDatabaseUrl:
        this.optionalString(this.configService.get<string>('MARKETPLACE_DATABASE_URL')) ||
        this.optionalString(this.configService.get<string>('CENTRAL_DATABASE_URL')),
      jwtSecret: this.optionalString(this.configService.get<string>('JWT_SECRET')),
      loginFrontendPort: this.optionalInteger(this.configService.get<string>('LOGIN_FRONTEND_PORT')),
      osFrontendPort: this.optionalInteger(this.configService.get<string>('OS_FRONTEND_PORT')),
      serviceSessionCookieMaxAgeSeconds:
        this.optionalInteger(this.configService.get<string>('SERVICE_SESSION_COOKIE_MAX_AGE_SECONDS')) || 28800,
      serviceSessionCookieSecure:
        this.normalizeChoice(
          this.configService.get<string>('SERVICE_SESSION_COOKIE_SECURE'),
          'false',
        ) === 'true',
    };
  }

  private parsePortRange(input: unknown, fallback: [number, number]): [number, number] {
    const raw = String(input || '').trim();
    const match = raw.match(/^(\d+)\s*-\s*(\d+)$/);
    if (!match) {
      return fallback;
    }

    const start = Number(match[1]);
    const end = Number(match[2]);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start <= 0 || end < start) {
      return fallback;
    }

    return [Math.trunc(start), Math.trunc(end)];
  }

  private async materializeReleaseSource(
    release: Record<string, any>,
    operationId: string,
    logOrder: number,
    actorId: string | null,
  ): Promise<MaterializedSource> {
    const workerConfig = this.getWorkerConfig();
    await fs.mkdir(workerConfig.tempRoot, { recursive: true });
    const tempDir = await fs.mkdtemp(path.join(workerConfig.tempRoot, `${release.repoName || 'service'}-`));
    const sourceRoot = path.join(tempDir, 'source');
    await fs.mkdir(sourceRoot, { recursive: true });

    const localSource = await this.tryMaterializeLocalGitTag(release, workerConfig.localSourceRoot, sourceRoot);
    if (localSource) {
      await this.appendOperationLog(
        operationId,
        logOrder,
        'info',
        'materialize-source',
        `Materialized release source from local git tag ${localSource.sourceRef}`,
        {
          sourceType: localSource.sourceType,
          sourceRef: localSource.sourceRef,
        },
        actorId,
      );
      return {
        ...localSource,
        tempDir,
      };
    }

    const archiveSource = await this.materializeGiteaTarball(release, sourceRoot);
    await this.appendOperationLog(
      operationId,
      logOrder,
      'info',
      'materialize-source',
      `Downloaded release source from Gitea tarball ${archiveSource.sourceRef}`,
      {
        sourceType: archiveSource.sourceType,
        sourceRef: archiveSource.sourceRef,
      },
      actorId,
    );
    return {
      ...archiveSource,
      tempDir,
    };
  }

  private async tryMaterializeLocalGitTag(
    release: Record<string, any>,
    localSourceRoot: string | null,
    destinationRoot: string,
  ): Promise<Omit<MaterializedSource, 'tempDir'> | null> {
    if (!localSourceRoot) {
      return null;
    }

    const repoName = this.optionalString(release.repoName);
    const serviceSlug = this.optionalString(release.serviceSlug);
    const candidates = Array.from(
      new Set([repoName, serviceSlug].map((item) => String(item || '').trim()).filter(Boolean)),
    );

    for (const candidate of candidates) {
      const repoPath = path.join(localSourceRoot, candidate);
      try {
        await fs.access(path.join(repoPath, '.git'));
      } catch (_) {
        continue;
      }

      const tag = this.requireString(release.releaseTag, 'releaseTag');
      try {
        await this.runCommand(
          'git',
          ['-c', `safe.directory=${repoPath}`, '-C', repoPath, 'rev-parse', '--verify', '--quiet', tag],
          undefined,
          30_000,
        );
      } catch (_) {
        continue;
      }

      const archivePath = path.join(destinationRoot, `${candidate}-${tag}.tar`);
      await this.runCommand(
        'git',
        ['-c', `safe.directory=${repoPath}`, '-C', repoPath, 'archive', '--format=tar', '-o', archivePath, tag],
        undefined,
        60_000,
      );
      await this.runCommand('tar', ['-xf', archivePath, '-C', destinationRoot], undefined, 60_000);
      return {
        rootPath: destinationRoot,
        sourceType: 'local-git-tag',
        sourceRef: `${candidate}@${tag}`,
      };
    }

    return null;
  }

  private async materializeGiteaTarball(
    release: Record<string, any>,
    destinationRoot: string,
  ): Promise<Omit<MaterializedSource, 'tempDir'>> {
    const tarballUrl = this.optionalString(release.tarballUrl) || null;
    if (!tarballUrl) {
      throw new InternalServerErrorException('Release tarball URL is missing and no local git tag was found');
    }

    const resolvedUrl = this.resolveGiteaUrl(tarballUrl);
    const archivePath = path.join(destinationRoot, 'release.tar.gz');
    const response = await fetch(resolvedUrl, {
      method: 'GET',
      headers: this.buildGiteaHeaders(),
    });

    if (!response.ok) {
      throw new GiteaHttpError(response.status, `Failed to download release tarball: ${response.status}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    await fs.writeFile(archivePath, Buffer.from(arrayBuffer));
    await this.runCommand('tar', ['-xzf', archivePath, '-C', destinationRoot], undefined, 120_000);

    const rootPath = await this.detectMaterializedSourceRoot(destinationRoot);
    return {
      rootPath,
      sourceType: 'gitea-tarball',
      sourceRef: resolvedUrl,
    };
  }

  private async detectMaterializedSourceRoot(destinationRoot: string) {
    const entries = await fs.readdir(destinationRoot, { withFileTypes: true });
    const dirs = entries
      .filter((entry) => entry.isDirectory())
      .map((entry) => path.join(destinationRoot, entry.name));
    if (dirs.length === 1) {
      return dirs[0];
    }
    return destinationRoot;
  }

  private async cleanupMaterializedSource(source: MaterializedSource | null) {
    if (!source?.tempDir) {
      return;
    }

    await fs.rm(source.tempDir, { recursive: true, force: true }).catch(() => undefined);
  }

  private resolveGiteaUrl(input: string) {
    if (/^https?:\/\//i.test(input)) {
      return input;
    }

    const baseUrl = this.optionalString(this.configService.get<string>('GITEA_BASE_URL'));
    if (!baseUrl) {
      throw new InternalServerErrorException('GITEA_BASE_URL is not configured');
    }

    return `${baseUrl.replace(/\/$/, '')}/${String(input || '').replace(/^\//, '')}`;
  }

  private buildGiteaHeaders(): Record<string, string> {
    const token = this.optionalString(this.configService.get<string>('GITEA_TOKEN'));
    const username = this.optionalString(this.configService.get<string>('GITEA_USERNAME'));
    const password = this.optionalString(this.configService.get<string>('GITEA_PASSWORD'));
    const headers: Record<string, string> = {};

    if (token) {
      headers.Authorization = `token ${token}`;
    } else if (username && password) {
      headers.Authorization = `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`;
    }

    return headers;
  }

  private async buildRuntimeComponentPlans(
    installation: any,
    componentDrafts: Record<string, any>[],
    manifest: Record<string, any>,
    workerConfig: WorkerConfig,
  ): Promise<RuntimeComponentPlan[]> {
    const usedPorts = await this.collectUsedHostPorts();
    const previousRuntimeMap = await this.readRuntimeRollbackMap(installation.id);
    const plans: RuntimeComponentPlan[] = [];

    for (const component of ['backend', 'frontend'] as const) {
      const draft =
        componentDrafts.find((item) => String(item?.component || '').toLowerCase() === component) || null;
      const manifestBlock = this.readObject(manifest[component]);
      const internalPort =
        this.optionalInteger(draft?.internalPort) || this.optionalInteger(manifestBlock.internalPort);
      if (!internalPort) {
        continue;
      }

      const runtimeName =
        this.optionalString(draft?.runtimeName) ||
        `mp-${installation.environmentCode}-${installation.serviceSlug}-${component}`;
      const containerName =
        this.optionalString(draft?.containerName) ||
        `mp-${installation.environmentCode}-${installation.serviceSlug}-${component}`;
      const healthPath =
        this.optionalString(this.readObject(draft?.runtimeMetadata).healthPath) ||
        this.optionalString(manifestBlock.healthPath) ||
        (component === 'backend' ? '/health' : '/');
      const previousRuntime =
        previousRuntimeMap[component] ||
        null;
      const preferredHostPort =
        this.optionalInteger(draft?.hostPort) ||
        this.optionalInteger(previousRuntime?.hostPort) ||
        null;
      const hostPort = await this.allocateHostPort(
        component,
        usedPorts,
        component === 'frontend' ? workerConfig.frontendPortRange : workerConfig.backendPortRange,
        preferredHostPort,
      );
      const imageTag = this.buildImageTag(
        installation.serviceSlug,
        component,
        installation.environmentCode,
        installation.catalogRelease?.releaseTag,
      );

      plans.push({
        component,
        runtimeName,
        containerName,
        internalPort,
        hostPort,
        healthPath,
        healthUrl: `http://${containerName}:${internalPort}${healthPath}`,
        imageTag,
      });
    }

    return plans;
  }

  private async collectUsedHostPorts() {
    const usedPorts = new Set<number>();
    const dbPorts = await this.prisma.serviceRuntimeAllocation.findMany({
      where: {
        isDeleted: false,
        deletedAt: null,
        hostPort: { not: null },
      },
      select: { hostPort: true },
    });
    dbPorts.forEach((item) => {
      if (typeof item.hostPort === 'number' && item.hostPort > 0) {
        usedPorts.add(item.hostPort);
      }
    });

    try {
      const { stdout } = await this.runCommand(
        'docker',
        ['ps', '--format', '{{.Ports}}'],
        undefined,
        30_000,
      );
      String(stdout || '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .forEach((line) => {
          const matches = line.matchAll(/:(\d+)->/g);
          for (const match of matches) {
            const port = Number(match[1]);
            if (Number.isFinite(port) && port > 0) {
              usedPorts.add(port);
            }
          }
        });
    } catch (_) {}

    return usedPorts;
  }

  private async allocateHostPort(
    component: 'frontend' | 'backend',
    usedPorts: Set<number>,
    range: [number, number],
    preferredHostPort: number | null,
  ) {
    if (
      preferredHostPort &&
      preferredHostPort >= range[0] &&
      preferredHostPort <= range[1] &&
      !usedPorts.has(preferredHostPort)
    ) {
      usedPorts.add(preferredHostPort);
      return preferredHostPort;
    }

    for (let port = range[0]; port <= range[1]; port += 1) {
      if (!usedPorts.has(port)) {
        usedPorts.add(port);
        return port;
      }
    }

    throw new InternalServerErrorException(
      `No free ${component} host port available in range ${range[0]}-${range[1]}`,
    );
  }

  private buildImageTag(
    serviceSlug: string,
    component: 'frontend' | 'backend',
    environmentCode: string,
    releaseTag: string | null | undefined,
  ) {
    const safeTag = String(releaseTag || 'latest')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'latest';
    const safeSlug = this.normalizeSlug(serviceSlug).replace(/[^a-z0-9._-]+/g, '-');
    const safeEnv = this.normalizeChoice(environmentCode, 'dev').replace(/[^a-z0-9._-]+/g, '-');
    return `theone-marketplace/${safeSlug}-${component}:${safeEnv}-${safeTag}`;
  }

  private async readRuntimeRollbackMap(installationId: string) {
    const operation = await this.prisma.serviceInstallOperation.findFirst({
      where: {
        installationId,
        isDeleted: false,
        deletedAt: null,
        rollbackStatus: 'ready',
      },
      orderBy: [{ createdAt: 'desc' }],
      select: {
        rollbackPlan: true,
      },
    });
    const runtimeMap: Record<string, any> = {};
    if (!operation?.rollbackPlan) {
      return runtimeMap;
    }

    try {
      const rollbackPlan = this.readRollbackPlan(operation.rollbackPlan);
      (rollbackPlan.runtimeAllocations || []).forEach((runtime: any) => {
        const component = String(runtime?.component || '').trim().toLowerCase();
        if (component) {
          runtimeMap[component] = runtime;
        }
      });
    } catch (_) {}

    return runtimeMap;
  }

  private buildComponentEnvMaps(
    installation: any,
    release: Record<string, any>,
    manifest: Record<string, any>,
    componentPlans: RuntimeComponentPlan[],
    workerConfig: WorkerConfig,
  ) {
    const overrides = this.resolveInstallValueOverrides(installation.installValues);
    const backendPlan = componentPlans.find((item) => item.component === 'backend') || null;
    const frontendPlan = componentPlans.find((item) => item.component === 'frontend') || null;
    const serviceKey = this.optionalString(installation.serviceKey) || installation.serviceSlug;
    const serviceSessionCookieName =
      this.optionalString(overrides.SERVICE_SESSION_COOKIE_NAME) ||
      this.buildServiceSessionCookieName(serviceKey);

    const commonEnv: Record<string, string> = {};
    Object.entries(overrides).forEach(([key, value]) => {
      if (value == null || value === '') {
        return;
      }
      commonEnv[key] = String(value);
    });

    if (!commonEnv.DATABASE_URL && workerConfig.defaultDatabaseUrl) {
      commonEnv.DATABASE_URL = workerConfig.defaultDatabaseUrl;
    }
    if (!commonEnv.JWT_SECRET && workerConfig.jwtSecret) {
      commonEnv.JWT_SECRET = workerConfig.jwtSecret;
    }
    if (!commonEnv.SSO_BACKEND_BASE_URL) {
      commonEnv.SSO_BACKEND_BASE_URL = workerConfig.internalSsoBaseUrl;
    }
    if (!commonEnv.INTERNAL_SSO_BASE_URL) {
      commonEnv.INTERNAL_SSO_BASE_URL = workerConfig.internalSsoBaseUrl;
    }
    if (!commonEnv.PUBLIC_SSO_BASE_URL) {
      commonEnv.PUBLIC_SSO_BASE_URL = workerConfig.internalSsoBaseUrl;
    }
    if (!commonEnv.SERVICE_KEY) {
      commonEnv.SERVICE_KEY = serviceKey;
    }
    if (!commonEnv.SERVICE_SESSION_COOKIE_NAME) {
      commonEnv.SERVICE_SESSION_COOKIE_NAME = serviceSessionCookieName;
    }
    if (!commonEnv.SERVICE_SESSION_COOKIE_MAX_AGE_SECONDS) {
      commonEnv.SERVICE_SESSION_COOKIE_MAX_AGE_SECONDS = String(
        workerConfig.serviceSessionCookieMaxAgeSeconds,
      );
    }
    if (!commonEnv.SERVICE_SESSION_COOKIE_SECURE) {
      commonEnv.SERVICE_SESSION_COOKIE_SECURE = workerConfig.serviceSessionCookieSecure ? 'true' : 'false';
    }
    if (!commonEnv.LOGIN_FRONTEND_PORT && workerConfig.loginFrontendPort) {
      commonEnv.LOGIN_FRONTEND_PORT = String(workerConfig.loginFrontendPort);
    }
    if (!commonEnv.OS_FRONTEND_PORT && workerConfig.osFrontendPort) {
      commonEnv.OS_FRONTEND_PORT = String(workerConfig.osFrontendPort);
    }
    if (!commonEnv.BACKEND_URL && backendPlan) {
      commonEnv.BACKEND_URL = `http://${backendPlan.containerName}:${backendPlan.internalPort}`;
    }

    const envMaps: Record<string, Record<string, string>> = {};
    componentPlans.forEach((plan) => {
      const componentEnv: Record<string, string> = {
        ...commonEnv,
        PORT: String(plan.internalPort),
      };

      if (plan.component === 'frontend' && !componentEnv.BACKEND_URL && backendPlan) {
        componentEnv.BACKEND_URL = `http://${backendPlan.containerName}:${backendPlan.internalPort}`;
      }

      envMaps[plan.component] = componentEnv;
    });

    return envMaps;
  }

  private resolveInstallValueOverrides(installValues: unknown) {
    const prepared = this.readObject(installValues);
    const rawOverrides = this.readObject(prepared.overrides);
    const envOverrides = this.readObject(rawOverrides.env);
    const merged = Object.keys(envOverrides).length > 0 ? envOverrides : rawOverrides;
    const resolved: Record<string, string> = {};

    Object.entries(merged).forEach(([key, rawValue]) => {
      const normalizedKey = String(key || '').trim();
      if (!normalizedKey) {
        return;
      }

      if (typeof rawValue === 'string' && rawValue.startsWith('env:')) {
        const envKey = rawValue.slice('env:'.length).trim();
        const envValue = envKey ? process.env[envKey] : '';
        if (envValue) {
          resolved[normalizedKey] = envValue;
        }
        return;
      }

      if (rawValue !== null && rawValue !== undefined && rawValue !== '') {
        resolved[normalizedKey] = String(rawValue);
      }
    });

    return resolved;
  }

  private validateManifestEnvSchema(
    manifest: Record<string, any>,
    envMaps: Record<string, Record<string, string>>,
  ) {
    const envSchema = Array.isArray(manifest.envSchema) ? manifest.envSchema : [];
    const unionEnv = {
      ...(envMaps.backend || {}),
      ...(envMaps.frontend || {}),
    };
    const missing = envSchema
      .filter((entry) => this.toBoolean(this.readObject(entry).required, false))
      .map((entry) => this.optionalString(this.readObject(entry).key))
      .filter((key): key is string => Boolean(key))
      .filter((key) => !this.optionalString(unionEnv[key]));

    if (missing.length > 0) {
      throw new BadRequestException(`Missing required environment values: ${missing.join(', ')}`);
    }
  }

  private async assertComponentSource(componentRoot: string, component: 'frontend' | 'backend') {
    try {
      await fs.access(componentRoot);
      await fs.access(path.join(componentRoot, 'Dockerfile'));
    } catch (_) {
      throw new BadRequestException(`Release source is missing ${component}/Dockerfile`);
    }
  }

  private async runContainer(
    plan: RuntimeComponentPlan,
    envMap: Record<string, string>,
    workerConfig: WorkerConfig,
    installation: any,
  ) {
    const dockerNetwork = await this.resolveMarketplaceDockerNetwork(workerConfig.dockerNetwork);
    const args = [
      'run',
      '-d',
      '--name',
      plan.containerName,
      '--restart',
      'unless-stopped',
      '--network',
      dockerNetwork,
      '--add-host',
      'host.docker.internal:host-gateway',
      '--label',
      'theone.marketplace.managed=true',
      '--label',
      `theone.marketplace.installation=${installation.id}`,
      '--label',
      `theone.marketplace.component=${plan.component}`,
      '-p',
      `${plan.hostPort}:${plan.internalPort}`,
    ];

    Object.entries(envMap).forEach(([key, value]) => {
      if (value == null || value === '') {
        return;
      }
      args.push('-e', `${key}=${value}`);
    });

    args.push(plan.imageTag);
    await this.runDockerCommand(args, undefined, 120_000);
  }

  private async resolveMarketplaceDockerNetwork(preferredNetwork: string) {
    const networks = await this.listDockerNetworks();
    if (preferredNetwork && networks.has(preferredNetwork)) {
      return preferredNetwork;
    }

    const runtimeNetworks = await this.detectCurrentRuntimeNetworks();
    const fallbackNetwork = runtimeNetworks.find((networkName) => networks.has(networkName)) || null;
    if (fallbackNetwork) {
      return fallbackNetwork;
    }

    const available = Array.from(networks).sort();
    if (preferredNetwork) {
      throw new InternalServerErrorException(
        `Marketplace docker network "${preferredNetwork}" not found and no runtime fallback network was detected. Available networks: ${available.join(', ') || 'none'}`,
      );
    }

    throw new InternalServerErrorException(
      `No usable marketplace docker network detected. Available networks: ${available.join(', ') || 'none'}`,
    );
  }

  private async listDockerNetworks() {
    try {
      const { stdout } = await this.runDockerCommand(
        ['network', 'ls', '--format', '{{.Name}}'],
        undefined,
        30_000,
      );
      return new Set(
        String(stdout || '')
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
      );
    } catch (_) {
      return new Set<string>();
    }
  }

  private async detectCurrentRuntimeNetworks() {
    const containerId = os.hostname();
    if (!containerId) {
      return [] as string[];
    }

    try {
      const { stdout } = await this.runDockerCommand(
        ['inspect', containerId, '--format', '{{json .NetworkSettings.Networks}}'],
        undefined,
        30_000,
      );
      const parsed = JSON.parse(String(stdout || '{}').trim() || '{}');
      return Object.keys(parsed || {});
    } catch (_) {
      return [] as string[];
    }
  }

  private async runDockerCommand(args: string[], cwd?: string, timeoutMs?: number) {
    return this.runCommand('docker', args, cwd, timeoutMs);
  }

  private async runDockerCommandWithProgress(
    args: string[],
    operationId: string,
    logOrder: number,
    phase: string,
    actorId: string | null,
    cwd?: string,
    timeoutMs?: number,
  ) {
    return this.runCommandWithProgress('docker', args, {
      cwd,
      timeoutMs,
      operationId,
      logOrder,
      phase,
      actorId,
    });
  }

  private async runCommand(
    command: string,
    args: string[],
    cwd?: string,
    timeoutMs = 120_000,
  ) {
    try {
      return await execFileAsync(command, args, {
        cwd,
        timeout: timeoutMs,
        maxBuffer: 16 * 1024 * 1024,
      });
    } catch (error: any) {
      const stderr = String(error?.stderr || '').trim();
      const stdout = String(error?.stdout || '').trim();
      const message =
        stderr ||
        stdout ||
        error?.message ||
        `${command} ${args.join(' ')} failed`;
      throw new InternalServerErrorException(message);
    }
  }

  private async runCommandWithProgress(
    command: string,
    args: string[],
    options: {
      cwd?: string;
      timeoutMs?: number;
      operationId: string;
      logOrder: number;
      phase: string;
      actorId: string | null;
    },
  ) {
    const { cwd, timeoutMs = 120_000, operationId, phase, actorId } = options;
    let logOrder = options.logOrder;

    return await new Promise<{ stdout: string; stderr: string; logOrder: number }>((resolve, reject) => {
      const child = spawn(command, args, {
        cwd,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      const stdoutChunks: string[] = [];
      const stderrChunks: string[] = [];
      let stdoutBuffer = '';
      let stderrBuffer = '';
      let appendQueue = Promise.resolve();
      let completed = false;
      let timeoutHandle: NodeJS.Timeout | null = null;

      const queueLog = (level: string, message: string, stream: 'stdout' | 'stderr') => {
        const normalizedMessage = this.normalizeOperationLogLine(message);
        if (!normalizedMessage) {
          return;
        }

        const nextLogOrder = logOrder++;
        appendQueue = appendQueue
          .catch(() => undefined)
          .then(() =>
            this.appendOperationLog(
              operationId,
              nextLogOrder,
              level,
              phase,
              normalizedMessage,
              {
                command,
                args,
                stream,
              },
              actorId,
            ),
          );
      };

      const flushBuffer = (stream: 'stdout' | 'stderr', final = false) => {
        const rawBuffer = stream === 'stdout' ? stdoutBuffer : stderrBuffer;
        const parts = rawBuffer.split(/\r?\n/);
        const remainder = final ? '' : parts.pop() || '';
        parts.forEach((line) => {
          queueLog(stream === 'stderr' ? 'warn' : 'info', line, stream);
        });
        if (stream === 'stdout') {
          stdoutBuffer = remainder;
        } else {
          stderrBuffer = remainder;
        }
      };

      const finalize = async (
        error: Error | null,
        stdout = stdoutChunks.join(''),
        stderr = stderrChunks.join(''),
      ) => {
        if (completed) {
          return;
        }
        completed = true;
        if (timeoutHandle) {
          clearTimeout(timeoutHandle);
        }
        flushBuffer('stdout', true);
        flushBuffer('stderr', true);
        await appendQueue;
        if (error) {
          reject(error);
        } else {
          resolve({ stdout, stderr, logOrder });
        }
      };

      if (timeoutMs > 0) {
        timeoutHandle = setTimeout(() => {
          try {
            child.kill('SIGTERM');
          } catch (_) {}
          const timeoutError = new InternalServerErrorException(
            `${command} ${args.join(' ')} timed out after ${timeoutMs}ms`,
          );
          void finalize(timeoutError);
        }, timeoutMs);
      }

      child.stdout?.on('data', (chunk: Buffer | string) => {
        const text = Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk || '');
        stdoutChunks.push(text);
        stdoutBuffer += text;
        flushBuffer('stdout');
      });

      child.stderr?.on('data', (chunk: Buffer | string) => {
        const text = Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk || '');
        stderrChunks.push(text);
        stderrBuffer += text;
        flushBuffer('stderr');
      });

      child.on('error', (error) => {
        const commandError = new InternalServerErrorException(
          error?.message || `${command} ${args.join(' ')} failed`,
        );
        void finalize(commandError);
      });

      child.on('close', (code) => {
        const stdout = stdoutChunks.join('');
        const stderr = stderrChunks.join('');
        if (code === 0) {
          void finalize(null, stdout, stderr);
          return;
        }

        const message =
          this.normalizeOperationLogLine(stderr) ||
          this.normalizeOperationLogLine(stdout) ||
          `${command} ${args.join(' ')} failed`;
        const commandError = new InternalServerErrorException(message);
        void finalize(commandError, stdout, stderr);
      });
    });
  }

  private normalizeOperationLogLine(value: unknown) {
    return String(value || '')
      .replace(/\u001b\[[0-9;]*m/g, '')
      .replace(/\r/g, '')
      .trim()
      .slice(0, 2000);
  }

  private async waitForHealth(url: string, timeoutMs: number, intervalMs: number, onAttempt?: (event: {
    attempt: number;
    ok: boolean;
    statusCode?: number;
    error?: string;
  }) => Promise<void> | void) {
    const startedAt = Date.now();
    let attempt = 0;
    while (Date.now() - startedAt < timeoutMs) {
      attempt += 1;
      try {
        const response = await fetch(url, { method: 'GET' });
        if (response.ok) {
          await onAttempt?.({
            attempt,
            ok: true,
            statusCode: response.status,
          });
          return { ok: true, statusCode: response.status };
        }
        await onAttempt?.({
          attempt,
          ok: false,
          statusCode: response.status,
        });
      } catch (error: any) {
        await onAttempt?.({
          attempt,
          ok: false,
          error: error?.message || 'request failed',
        });
        if (Date.now() - startedAt >= timeoutMs) {
          return { ok: false, error: error?.message || 'request failed' };
        }
      }

      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }

    return { ok: false, error: 'timed out' };
  }

  private async waitForHealthWithLogs(
    plan: RuntimeComponentPlan,
    operationId: string,
    logOrder: number,
    actorId: string | null,
    timeoutMs: number,
    intervalMs: number,
  ) {
    let nextLogOrder = logOrder;
    let lastLoggedAttempt = 0;
    await this.appendOperationLog(
      operationId,
      nextLogOrder++,
      'info',
      'smoke-test',
      `Starting smoke test for ${plan.component} at ${plan.healthUrl}`,
      {
        component: plan.component,
        healthUrl: plan.healthUrl,
      },
      actorId,
    );

    const health = await this.waitForHealth(plan.healthUrl, timeoutMs, intervalMs, async (event) => {
      const shouldLog = event.ok || event.attempt === 1 || event.attempt - lastLoggedAttempt >= 4;
      if (!shouldLog) {
        return;
      }
      lastLoggedAttempt = event.attempt;
      await this.appendOperationLog(
        operationId,
        nextLogOrder++,
        event.ok ? 'info' : 'warn',
        'smoke-test',
        event.ok
          ? `${plan.component} smoke test passed on attempt ${event.attempt}`
          : `${plan.component} smoke test attempt ${event.attempt} pending`,
        {
          component: plan.component,
          healthUrl: plan.healthUrl,
          statusCode: event.statusCode || null,
          error: event.error || null,
        },
        actorId,
      );
    });

    return {
      health,
      logOrder: nextLogOrder,
    };
  }

  private async fetchContainerLogs(containerName: string) {
    try {
      const { stdout, stderr } = await this.runDockerCommand(
        ['logs', '--tail', '120', containerName],
        undefined,
        30_000,
      );
      return [stdout, stderr].filter(Boolean).join('\n').trim();
    } catch (error: any) {
      return error?.message || 'failed to load container logs';
    }
  }

  private normalizeRegistryPayload(
    installation: any,
    release: Record<string, any>,
    input: Record<string, any>,
    actualLaunchUrl: string | null,
  ) {
    const payload = this.readObject(input);
    const titleZh =
      this.optionalString(this.readObject((payload.translations || [])[0]).title) ||
      this.optionalString(release.displayNameZh) ||
      installation.serviceSlug;
    const titleEn =
      this.optionalString(
        (Array.isArray(payload.translations) ? payload.translations : []).find(
          (entry: any) => String(entry?.locale || '').toLowerCase() === 'en',
        )?.title,
      ) ||
      this.optionalString(release.displayNameEn) ||
      installation.serviceSlug;
    const derivedIconUrl = this.resolveRelativeIconUrl(
      this.optionalString(payload.iconUrl) || this.optionalString(release.iconUrl),
      actualLaunchUrl,
    );

    return {
      environmentCode: installation.environmentCode,
      appId: this.optionalString(payload.appId) || installation.appId || installation.serviceSlug,
      serviceKey:
        this.optionalString(payload.serviceKey) ||
        this.optionalString(installation.serviceKey) ||
        installation.serviceSlug,
      kind: this.optionalString(payload.kind) || this.optionalString(release.kind) || 'micro',
      authMode:
        this.optionalString(payload.authMode) || this.optionalString(release.authMode) || 'none',
      sortOrder: this.optionalInteger(payload.sortOrder) || 1000,
      launchUrl: actualLaunchUrl || installation.plannedLaunchUrl || 'http://{hostname}/',
      iconUrl: derivedIconUrl,
      isEnabled: this.toBoolean(payload.isEnabled, true),
      requiresCentralAdmin: this.toBoolean(payload.requiresCentralAdmin, false),
      allowedCompanyCodes: this.normalizeList(payload.allowedCompanyCodes),
      allowedAccountTypes: this.normalizeList(payload.allowedAccountTypes),
      allowedDisplayRoleKeys: this.normalizeList(payload.allowedDisplayRoleKeys),
      allowedTenantRoleNames: this.normalizeList(payload.allowedTenantRoleNames),
      searchKeywords: this.normalizeList(payload.searchKeywords),
      translations:
        Array.isArray(payload.translations) && payload.translations.length > 0
          ? payload.translations
          : [
              {
                locale: 'zh-Hant',
                title: titleZh,
                badge: this.optionalString(payload.badgeZh),
                description: this.optionalString(release.repoFullName)
                  ? `${release.repoFullName} @ ${release.releaseTag || '-'}`
                  : null,
                searchKeywords: this.normalizeList(payload.searchKeywords),
              },
              {
                locale: 'en',
                title: titleEn,
                badge: this.optionalString(payload.badgeEn),
                description: this.optionalString(release.repoFullName)
                  ? `${release.repoFullName} @ ${release.releaseTag || '-'}`
                  : null,
                searchKeywords: this.normalizeList(payload.searchKeywords),
              },
            ],
    };
  }

  private resolveRelativeIconUrl(iconUrl: string | null, launchUrl: string | null) {
    const rawIconUrl = this.optionalString(iconUrl);
    if (!rawIconUrl) {
      return null;
    }

    const baseLaunchUrl = this.optionalString(launchUrl);
    const launchOriginMatch = baseLaunchUrl.match(/^(https?:\/\/[^/]+)/i);
    if (rawIconUrl.includes('{hostname}') && launchOriginMatch) {
      const rewritten = rawIconUrl.replace(
        /^https?:\/\/\{hostname\}(?::\d+)?/i,
        launchOriginMatch[1],
      );
      if (rewritten && rewritten !== rawIconUrl) {
        return rewritten;
      }
    }

    if (
      /^https?:\/\//i.test(rawIconUrl) ||
      rawIconUrl.startsWith('//') ||
      rawIconUrl.startsWith('data:') ||
      rawIconUrl.startsWith('services/') ||
      rawIconUrl.startsWith('icons/')
    ) {
      return rawIconUrl;
    }

    if (!baseLaunchUrl) {
      return rawIconUrl;
    }

    const originMatch = baseLaunchUrl.match(/^(https?:\/\/[^/]+)/i);
    if (rawIconUrl.startsWith('/')) {
      return originMatch ? `${originMatch[1]}${rawIconUrl}` : rawIconUrl;
    }

    const normalizedBase = baseLaunchUrl.endsWith('/') ? baseLaunchUrl : `${baseLaunchUrl}/`;
    return `${normalizedBase}${rawIconUrl.replace(/^\.\//, '')}`;
  }

  private async tryRollbackApplyFailure(
    rollbackPlan: OperationSnapshot,
    installation: any,
    actorClaims: UserClaims,
    operationId: string,
    logOrder: number,
  ) {
    const result = {
      attempted: false,
      recovered: false,
      logOrder,
    };
    if (rollbackPlan.mode !== 'restore-existing' || !rollbackPlan.installation) {
      return result;
    }

    const runtimeAllocations = Array.isArray(rollbackPlan.runtimeAllocations)
      ? rollbackPlan.runtimeAllocations
      : [];
    const hasDeploymentImages = runtimeAllocations.some(
      (runtime) => this.optionalString(this.readObject(runtime.runtimeMetadata).imageTag),
    );
    if (!hasDeploymentImages) {
      return result;
    }

    result.attempted = true;
    const previousRelease = rollbackPlan.installation.catalogReleaseId
      ? await this.prisma.serviceCatalogRelease.findUnique({
          where: { id: rollbackPlan.installation.catalogReleaseId },
        })
      : null;
    if (!previousRelease || previousRelease.isDeleted || previousRelease.deletedAt !== null) {
      return result;
    }

    const previousInstallation = {
      ...installation,
      environmentCode: rollbackPlan.installation.environmentCode || installation.environmentCode,
      serviceSlug: rollbackPlan.installation.serviceSlug || installation.serviceSlug,
      serviceKey: rollbackPlan.installation.serviceKey || installation.serviceKey,
      installValues: rollbackPlan.installation.installValues || installation.installValues,
      catalogRelease: previousRelease,
    };
    const workerConfig = this.getWorkerConfig();
    const previousManifest = this.readObject(previousRelease.manifestJson);
    const componentPlans = runtimeAllocations
      .filter((runtime) => this.optionalString(runtime.component))
      .map((runtime) => {
        const metadata = this.readObject(runtime.runtimeMetadata);
        return {
          component: runtime.component,
          runtimeName: this.optionalString(runtime.runtimeName) || `mp-${previousInstallation.environmentCode}-${previousInstallation.serviceSlug}-${runtime.component}`,
          containerName: this.optionalString(runtime.containerName) || `mp-${previousInstallation.environmentCode}-${previousInstallation.serviceSlug}-${runtime.component}`,
          internalPort: this.optionalInteger(runtime.internalPort) || this.optionalInteger(this.readObject(previousManifest[runtime.component]).internalPort) || 0,
          hostPort: this.optionalInteger(runtime.hostPort) || 0,
          healthPath: this.optionalString(metadata.healthPath) || this.optionalString(this.readObject(previousManifest[runtime.component]).healthPath) || (runtime.component === 'backend' ? '/health' : '/'),
          healthUrl: this.optionalString(runtime.healthUrl) || '',
          imageTag: this.optionalString(metadata.imageTag) || this.optionalString(metadata.deployment?.imageTag) || '',
        };
      })
      .filter((plan) => plan.internalPort > 0 && plan.hostPort > 0 && plan.imageTag);

    if (componentPlans.length === 0) {
      return result;
    }

    const envMapByComponent = this.buildComponentEnvMaps(
      previousInstallation,
      previousRelease,
      previousManifest,
      componentPlans as RuntimeComponentPlan[],
      workerConfig,
    );

    await this.appendOperationLog(
      operationId,
      result.logOrder++,
      'warning',
      'rollback-runtime',
      'Attempting automatic runtime rollback to the previous successful deployment',
      {
        previousCatalogReleaseId: previousRelease.id,
        releaseTag: previousRelease.releaseTag,
      },
      await this.resolveActorCentralUserId(actorClaims),
    );

    try {
      for (const plan of componentPlans as RuntimeComponentPlan[]) {
        await this.removeContainerIfExists(plan.containerName);
      }
      for (const component of ['backend', 'frontend'] as const) {
        const plan = (componentPlans as RuntimeComponentPlan[]).find((item) => item.component === component);
        if (!plan) continue;
        await this.runContainer(plan, envMapByComponent[component] || {}, workerConfig, previousInstallation);
        const health = await this.waitForHealth(plan.healthUrl, 60_000, 2_500);
        if (!health.ok) {
          throw new InternalServerErrorException(`Automatic rollback health check failed for ${plan.component}`);
        }
      }
      result.recovered = true;
      await this.appendOperationLog(
        operationId,
        result.logOrder++,
        'info',
        'rollback-runtime',
        'Automatic runtime rollback completed',
        {
          restoredReleaseTag: previousRelease.releaseTag,
        },
        await this.resolveActorCentralUserId(actorClaims),
      );
    } catch (error: any) {
      await this.appendOperationLog(
        operationId,
        result.logOrder++,
        'error',
        'rollback-runtime',
        error?.message || 'Automatic runtime rollback failed',
        {
          stack: this.optionalString(error?.stack),
        },
        await this.resolveActorCentralUserId(actorClaims),
      );
    }

    return result;
  }

  private async containerExists(containerName: string) {
    try {
      const { stdout } = await this.runDockerCommand(
        ['container', 'inspect', containerName, '--format', '{{.Name}}'],
        undefined,
        20_000,
      );
      return Boolean(String(stdout || '').trim());
    } catch (_) {
      return false;
    }
  }

  private async removeContainerIfExists(containerName: string) {
    if (!(await this.containerExists(containerName))) {
      return;
    }
    await this.runDockerCommand(['rm', '-f', containerName], undefined, 60_000);
  }

  private buildServiceSessionCookieName(serviceKey: string) {
    const normalized = String(serviceKey || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    return `svc_sid_${normalized || 'service'}`;
  }

  private normalizeCatalogRelease(
    repo: GiteaRepo,
    release: Record<string, any>,
    parsedManifest: ParsedManifestResult,
    manifestPath: string,
  ) {
    const manifest = parsedManifest.manifestJson || {};
    const displayName = this.readObject(manifest.displayName);
    const routeHint = this.readObject(manifest.routeHint);
    const frontend = this.readObject(manifest.frontend);
    const backend = this.readObject(manifest.backend);
    const serviceSlug = this.normalizeSlug(
      this.optionalString(manifest.serviceSlug) || repo.name,
    );

    return {
      sourceProvider: 'gitea',
      repoOwner: repo.owner,
      repoName: repo.name,
      repoFullName: repo.fullName,
      releaseExternalId: this.optionalString(release.releaseExternalId),
      releaseTag: this.requireString(release.releaseTag, 'releaseTag'),
      releaseName: this.optionalString(release.releaseName),
      releaseBody: this.optionalString(release.releaseBody),
      releasePageUrl: this.optionalString(release.releasePageUrl),
      releaseApiUrl: this.optionalString(release.releaseApiUrl),
      tarballUrl: this.optionalString(release.tarballUrl),
      zipballUrl: this.optionalString(release.zipballUrl),
      manifestPath,
      manifestStatus: parsedManifest.status,
      manifestError: parsedManifest.error,
      manifestJson: manifest,
      serviceSlug,
      serviceKey: this.optionalString(manifest.serviceKey),
      displayNameZh:
        this.optionalString(displayName['zh-Hant']) ||
        this.optionalString(displayName.zh) ||
        this.optionalString(release.releaseName) ||
        repo.name,
      displayNameEn:
        this.optionalString(displayName.en) ||
        this.optionalString(release.releaseName) ||
        repo.name,
      iconUrl: this.optionalString(manifest.iconUrl),
      authMode: this.optionalString(manifest.authMode),
      kind: this.optionalString(manifest.kind),
      routeMode: this.optionalString(routeHint.mode),
      routeSlug: this.optionalString(routeHint.slug) || serviceSlug,
      frontendImage: this.optionalString(frontend.image),
      frontendInternalPort: this.optionalInteger(frontend.internalPort),
      backendImage: this.optionalString(backend.image),
      backendInternalPort: this.optionalInteger(backend.internalPort),
      isPrerelease: this.toBoolean(release.isPrerelease, false),
      isDraft: this.toBoolean(release.isDraft, false),
      publishedAt: this.optionalDate(release.publishedAt),
      syncedAt: new Date(),
      deletedAt: null,
      deletedBy: null,
      isDeleted: false,
    };
  }

  private buildRuntimeDrafts(
    installationId: string,
    environmentCode: string,
    serviceSlug: string,
    release: Record<string, any>,
    manifest: Record<string, any>,
  ) {
    const components = ['frontend', 'backend'];
    const drafts = [] as Array<Record<string, any>>;

    components.forEach((component) => {
      const block = this.readObject(manifest[component]);
      const image =
        component === 'frontend'
          ? this.optionalString(release.frontendImage)
          : this.optionalString(release.backendImage);
      const internalPort =
        component === 'frontend'
          ? this.optionalInteger(release.frontendInternalPort)
          : this.optionalInteger(release.backendInternalPort);
      const healthPath =
        this.optionalString(block.healthPath) || (component === 'backend' ? '/health' : '/');

      if (!image && !internalPort) {
        return;
      }

      const runtimeName = `mp-${environmentCode}-${serviceSlug}-${component}`.replace(
        /[^a-zA-Z0-9_-]+/g,
        '-',
      );
      drafts.push({
        installationId,
        component,
        runtimeName,
        containerName: runtimeName,
        internalPort,
        hostPort: null,
        healthUrl: internalPort ? `http://${runtimeName}:${internalPort}${healthPath}` : null,
        healthStatus: 'planned',
        runtimeMetadata: {
          image,
          healthPath,
          type: this.optionalString(block.type),
        },
      });
    });

    return drafts;
  }

  private buildRouteBindingDraft(
    installationId: string,
    publicUrl: string | null,
    routeMode: string,
    routeSlug: string,
  ) {
    if (!publicUrl) {
      return null;
    }

    const hostMatch = publicUrl.match(/^[a-z]+:\/\/([^/]+)/i);
    const pathMatch = publicUrl.match(/^[a-z]+:\/\/[^/]+(\/.*)?$/i);

    return {
      installationId,
      routeMode,
      routeHost: hostMatch ? hostMatch[1] : null,
      routePath: pathMatch && pathMatch[1] ? pathMatch[1] : '/',
      publicUrl,
      ingressProvider: routeMode === 'port' ? 'direct-port' : 'pending-ingress',
      bindingMetadata: {
        routeSlug,
        source: 'draft-plan',
      },
      isActive: false,
    };
  }

  private derivePlannedLaunchUrl(
    environmentCode: string,
    release: Record<string, any>,
    routeMode: string,
  ) {
    const serviceSlug = this.normalizeSlug(release.routeSlug || release.serviceSlug || release.repoName);
    const frontendPort = this.optionalInteger(release.frontendInternalPort);
    const envDomain = this.resolveEnvironmentDomain(environmentCode);

    if (routeMode === 'subdomain' && envDomain) {
      return `https://${serviceSlug}.${envDomain}/`;
    }
    if (routeMode === 'path' && envDomain) {
      return `https://${envDomain}/apps/${serviceSlug}/`;
    }
    if (frontendPort) {
      return this.buildPortLaunchUrl(environmentCode, frontendPort);
    }
    if (envDomain) {
      return `https://${envDomain}/apps/${serviceSlug}/`;
    }
    return null;
  }

  private deriveRouteMode(release: Record<string, any>) {
    if (this.optionalString(release.routeMode)) {
      return this.normalizeChoice(release.routeMode, 'port');
    }
    if (this.optionalInteger(release.frontendInternalPort)) {
      return 'port';
    }
    return 'subdomain';
  }

  private resolveEnvironmentDomain(environmentCode: string) {
    const normalized = this.normalizeChoice(environmentCode, 'dev').toUpperCase();
    const configured = this.optionalString(
      this.configService.get<string>(`MARKETPLACE_PUBLIC_DOMAIN_${normalized}`),
    );
    if (configured) {
      return configured;
    }

    const shared = this.optionalString(this.configService.get<string>('MARKETPLACE_PUBLIC_DOMAIN'));
    if (shared) {
      return shared;
    }

    return null;
  }

  private buildPortLaunchUrl(environmentCode: string, port: number) {
    const publicHost = this.resolveEnvironmentPublicHost(environmentCode);
    if (publicHost) {
      return `http://${publicHost}:${port}/`;
    }
    return `http://{hostname}:${port}/`;
  }

  private resolveEnvironmentPublicHost(environmentCode: string) {
    const normalized = this.normalizeChoice(environmentCode, 'dev').toUpperCase();
    const configured = this.optionalString(
      this.configService.get<string>(`MARKETPLACE_PUBLIC_HOST_${normalized}`),
    );
    if (configured) {
      return configured;
    }

    const shared = this.optionalString(this.configService.get<string>('MARKETPLACE_PUBLIC_HOST'));
    if (shared) {
      return shared;
    }

    return null;
  }

  private mergeInstallValues(
    installValues: Record<string, any>,
    manifest: Record<string, any>,
  ): Record<string, any> {
    return {
      manifestEnvSchema: Array.isArray(manifest.envSchema) ? manifest.envSchema : [],
      overrides: this.readObject(installValues),
    };
  }

  private buildRollbackPlan(existingInstallation: any): OperationSnapshot {
    if (!existingInstallation) {
      return {
        mode: 'delete-created-installation',
      };
    }

    return {
      mode: 'restore-existing',
      installation: {
        id: existingInstallation.id,
        environmentCode: existingInstallation.environmentCode,
        serviceSlug: existingInstallation.serviceSlug,
        appId: existingInstallation.appId,
        serviceKey: existingInstallation.serviceKey,
        catalogReleaseId: existingInstallation.catalogReleaseId,
        desiredState: existingInstallation.desiredState,
        installStatus: existingInstallation.installStatus,
        plannedLaunchUrl: existingInstallation.plannedLaunchUrl,
        installValues: existingInstallation.installValues,
        notes: existingInstallation.notes,
        lastError: existingInstallation.lastError,
      },
      runtimeAllocations: (existingInstallation.runtimeAllocations || []).map((runtime: any) => ({
        component: runtime.component,
        runtimeName: runtime.runtimeName,
        containerName: runtime.containerName,
        internalPort: runtime.internalPort,
        hostPort: runtime.hostPort,
        healthUrl: runtime.healthUrl,
        healthStatus: runtime.healthStatus,
        runtimeMetadata: runtime.runtimeMetadata,
      })),
      routeBindings: (existingInstallation.routeBindings || []).map((binding: any) => ({
        routeMode: binding.routeMode,
        routeHost: binding.routeHost,
        routePath: binding.routePath,
        publicUrl: binding.publicUrl,
        ingressProvider: binding.ingressProvider,
        bindingMetadata: binding.bindingMetadata,
        isActive: binding.isActive,
      })),
    };
  }

  private readRollbackPlan(input: unknown): OperationSnapshot {
    const plan = this.readObject(input);
    const mode = String(plan.mode || '').trim();
    if (mode === 'restore-existing' || mode === 'delete-created-installation') {
      return {
        mode,
        installation: this.readObject(plan.installation),
        runtimeAllocations: Array.isArray(plan.runtimeAllocations) ? plan.runtimeAllocations : [],
        routeBindings: Array.isArray(plan.routeBindings) ? plan.routeBindings : [],
      };
    }
    throw new BadRequestException('Rollback plan is missing or invalid');
  }

  private toInstallationSummary(item: any) {
    return {
      id: item.id,
      environmentCode: item.environmentCode,
      serviceSlug: item.serviceSlug,
      appId: item.appId,
      serviceKey: item.serviceKey,
      desiredState: item.desiredState,
      installStatus: item.installStatus,
      plannedLaunchUrl: item.plannedLaunchUrl,
      installValues: item.installValues,
      notes: item.notes,
      lastError: item.lastError,
      updatedAt: item.updatedAt,
      catalogRelease: item.catalogRelease
        ? {
            id: item.catalogRelease.id,
            releaseTag: item.catalogRelease.releaseTag,
            releaseName: item.catalogRelease.releaseName,
            repoFullName: item.catalogRelease.repoFullName,
            displayNameZh: item.catalogRelease.displayNameZh,
            displayNameEn: item.catalogRelease.displayNameEn,
            manifestStatus: item.catalogRelease.manifestStatus,
          }
        : null,
      runtimeAllocations: (item.runtimeAllocations || []).map((runtime: any) => ({
        id: runtime.id,
        component: runtime.component,
        runtimeName: runtime.runtimeName,
        containerName: runtime.containerName,
        internalPort: runtime.internalPort,
        hostPort: runtime.hostPort,
        healthUrl: runtime.healthUrl,
        healthStatus: runtime.healthStatus,
        runtimeMetadata: runtime.runtimeMetadata,
      })),
      routeBindings: (item.routeBindings || []).map((binding: any) => ({
        id: binding.id,
        routeMode: binding.routeMode,
        routeHost: binding.routeHost,
        routePath: binding.routePath,
        publicUrl: binding.publicUrl,
        ingressProvider: binding.ingressProvider,
        isActive: binding.isActive,
        bindingMetadata: binding.bindingMetadata,
      })),
    };
  }

  private toOperationSummary(item: any, includeLogs = false) {
    return {
      id: item.id,
      installationId: item.installationId,
      operationType: item.operationType,
      status: item.status,
      progressPercent: item.progressPercent,
      currentStep: item.currentStep,
      startedAt: item.startedAt,
      finishedAt: item.finishedAt,
      errorCode: item.errorCode,
      errorMessage: item.errorMessage,
      recoveryHint: item.recoveryHint,
      rollbackStatus: item.rollbackStatus,
      rollbackCompletedAt: item.rollbackCompletedAt,
      metadata: item.metadata,
      installation: item.installation
        ? {
            id: item.installation.id,
            environmentCode: item.installation.environmentCode,
            serviceSlug: item.installation.serviceSlug,
            appId: item.installation.appId,
          }
        : null,
      logs: includeLogs
        ? (item.logs || []).map((log: any) => ({
            id: log.id,
            logOrder: log.logOrder,
            level: log.level,
            phase: log.phase,
            message: log.message,
            details: log.details,
            occurredAt: log.occurredAt,
          }))
        : undefined,
    };
  }

  private async fetchOperationSummary(operationId: string) {
    const item = await this.prisma.serviceInstallOperation.findUnique({
      where: { id: operationId },
      include: {
        installation: {
          select: {
            id: true,
            environmentCode: true,
            serviceSlug: true,
            appId: true,
          },
        },
        logs: {
          where: {
            isDeleted: false,
            deletedAt: null,
          },
          orderBy: [{ logOrder: 'asc' }, { occurredAt: 'asc' }],
        },
      },
    });

    return item ? this.toOperationSummary(item, true) : null;
  }

  private async appendOperationLog(
    operationId: string,
    logOrder: number,
    level: string,
    phase: string,
    message: string,
    details: Record<string, any>,
    actorId: string | null,
  ) {
    await this.prisma.serviceInstallOperationLog.create({
      data: {
        operationId,
        logOrder,
        level,
        phase,
        message,
        details,
        createdBy: actorId,
        updatedBy: actorId,
      },
    });
  }

  private mergeJson(baseValue: unknown, patchValue: Record<string, any>) {
    return {
      ...this.readObject(baseValue),
      ...this.readObject(patchValue),
    };
  }

  private prepareSyncInput(input: Record<string, any>) {
    const repoOwner =
      this.optionalString(input?.repoOwner) ||
      this.optionalString(this.configService.get<string>('GITEA_DEFAULT_OWNER')) ||
      this.optionalString(this.configService.get<string>('GITEA_DEFAULT_ORG'));
    if (!repoOwner) {
      throw new InternalServerErrorException('GITEA_DEFAULT_OWNER is not configured');
    }

    const repoNames = this.normalizeList(input?.repoNames);
    const manifestPath =
      this.optionalString(input?.manifestPath) ||
      this.optionalString(this.configService.get<string>('GITEA_SERVICE_MANIFEST_PATH')) ||
      'theone-service.manifest.json';

    return {
      repoOwner,
      repoNames,
      manifestPath,
      includePrerelease: this.toBoolean(input?.includePrerelease, false),
      limitPerRepo: Math.max(1, this.optionalInteger(input?.limitPerRepo) || 10),
    };
  }

  private prepareInstallationPlanInput(input: Record<string, any>) {
    const catalogReleaseId = this.requireString(input?.catalogReleaseId, 'catalogReleaseId');
    const environmentCode = this.normalizeEnvironmentCode(input?.environmentCode);

    return {
      catalogReleaseId,
      environmentCode,
      appId: this.optionalString(input?.appId),
      serviceKey: this.optionalString(input?.serviceKey),
      plannedLaunchUrl: this.optionalString(input?.plannedLaunchUrl),
      routeMode: this.optionalString(input?.routeMode),
      notes: this.optionalString(input?.notes),
      installValues: this.readObject(input?.installValues),
    };
  }

  private async giteaGetJson<T>(path: string): Promise<T> {
    const baseUrl = this.optionalString(this.configService.get<string>('GITEA_BASE_URL'));
    if (!baseUrl) {
      throw new InternalServerErrorException('GITEA_BASE_URL is not configured');
    }

    const token = this.optionalString(this.configService.get<string>('GITEA_TOKEN'));
    const username = this.optionalString(this.configService.get<string>('GITEA_USERNAME'));
    const password = this.optionalString(this.configService.get<string>('GITEA_PASSWORD'));
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    if (token) {
      headers.Authorization = `token ${token}`;
    } else if (username && password) {
      headers.Authorization = `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`;
    }

    const response = await fetch(`${baseUrl.replace(/\/$/, '')}${path}`, {
      method: 'GET',
      headers,
    });
    const rawText = await response.text();

    if (!response.ok) {
      throw new GiteaHttpError(
        response.status,
        rawText || `Gitea request failed with status ${response.status}`,
      );
    }

    if (!rawText) {
      return null as T;
    }

    try {
      return JSON.parse(rawText) as T;
    } catch (error: any) {
      throw new GiteaHttpError(response.status, error?.message || 'Invalid JSON from Gitea');
    }
  }

  private async resolveActorCentralUserId(claims: UserClaims): Promise<string | null> {
    const email = String(claims?.email || '').trim();
    const username = String(claims?.username || '').trim();

    if (email || username) {
      const actor = await this.prisma.centralUser.findFirst({
        where: {
          isDeleted: false,
          deletedAt: null,
          OR: [
            ...(email ? [{ email: { equals: email, mode: 'insensitive' as const } }] : []),
            ...(username
              ? [{ username: { equals: username, mode: 'insensitive' as const } }]
              : []),
          ],
        },
        select: { id: true },
      });

      if (actor?.id) {
        return actor.id;
      }
    }

    const systemUser = await this.prisma.centralUser.findFirst({
      where: {
        username: 'system',
        isDeleted: false,
        deletedAt: null,
      },
      select: { id: true },
    });

    return systemUser?.id || null;
  }

  private encodePath(path: string) {
    return String(path || '')
      .split('/')
      .map((segment) => encodeURIComponent(segment))
      .join('/');
  }

  private readObject(value: unknown): Record<string, any> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return {};
    }
    return value as Record<string, any>;
  }

  private normalizeList(input: unknown): string[] {
    const values = Array.isArray(input)
      ? input
      : typeof input === 'string'
        ? input.split(/[\n,]/g)
        : [];

    return Array.from(
      new Set(
        values
          .map((item) => String(item || '').trim())
          .filter(Boolean),
      ),
    );
  }

  private normalizeChoice(value: unknown, fallback: string) {
    const normalized = String(value || '').trim().toLowerCase();
    return normalized || fallback;
  }

  private resolveAllowedEnvironments() {
    const configured = this.normalizeList(
      this.configService.get<string>('MARKETPLACE_ALLOWED_ENVIRONMENTS'),
    )
      .map((item) => this.normalizeChoice(item, ''))
      .filter(Boolean);

    if (configured.length > 0) {
      return Array.from(new Set(configured));
    }

    const defaultEnvironment = this.optionalString(
      this.configService.get<string>('MARKETPLACE_DEFAULT_ENVIRONMENT'),
    );
    if (defaultEnvironment) {
      return [this.normalizeChoice(defaultEnvironment, 'dev')];
    }

    return ['dev', 'uat'];
  }

  private resolveDefaultEnvironment(allowedEnvironments = this.resolveAllowedEnvironments()) {
    const configured = this.optionalString(
      this.configService.get<string>('MARKETPLACE_DEFAULT_ENVIRONMENT'),
    );
    const normalizedConfigured = this.normalizeChoice(configured, allowedEnvironments[0] || 'dev');
    if (allowedEnvironments.includes(normalizedConfigured)) {
      return normalizedConfigured;
    }
    return allowedEnvironments[0] || 'dev';
  }

  private normalizeEnvironmentCode(value: unknown) {
    const allowedEnvironments = this.resolveAllowedEnvironments();
    const normalized = this.normalizeChoice(
      value,
      this.resolveDefaultEnvironment(allowedEnvironments),
    );
    this.assertEnvironmentAllowed(normalized);
    return normalized;
  }

  private assertEnvironmentAllowed(environmentCode: unknown, message?: string) {
    const normalized = this.normalizeChoice(environmentCode, '');
    const allowedEnvironments = this.resolveAllowedEnvironments();
    if (normalized && allowedEnvironments.includes(normalized)) {
      return normalized;
    }

    const suffix = allowedEnvironments.length
      ? `Allowed environment(s): ${allowedEnvironments.join(', ')}`
      : 'No marketplace environments are enabled on this runtime.';
    throw new BadRequestException(
      message || `Environment ${normalized || '(empty)'} is not enabled on this marketplace runtime. ${suffix}`,
    );
  }

  private normalizeSlug(value: unknown) {
    const normalized = String(value || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9/_-]+/g, '-')
      .replace(/\/+/g, '-')
      .replace(/^-+|-+$/g, '');

    if (!normalized) {
      throw new BadRequestException('serviceSlug is required');
    }

    return normalized;
  }

  private requireString(value: unknown, fieldName: string) {
    const normalized = String(value || '').trim();
    if (!normalized) {
      throw new BadRequestException(`${fieldName} is required`);
    }
    return normalized;
  }

  private optionalString(value: unknown): string | null {
    const normalized = String(value || '').trim();
    return normalized || null;
  }

  private optionalInteger(value: unknown): number | null {
    if (value === null || value === undefined || value === '') {
      return null;
    }
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) {
      return null;
    }
    return Math.trunc(parsed);
  }

  private optionalDate(value: unknown): Date | null {
    const normalized = this.optionalString(value);
    if (!normalized) {
      return null;
    }
    const parsed = new Date(normalized);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  private toBoolean(value: unknown, fallback: boolean) {
    if (typeof value === 'boolean') {
      return value;
    }
    if (typeof value === 'number') {
      return value !== 0;
    }
    if (typeof value === 'string') {
      const normalized = value.trim().toLowerCase();
      if (normalized === 'true') return true;
      if (normalized === 'false') return false;
    }
    return fallback;
  }
}
