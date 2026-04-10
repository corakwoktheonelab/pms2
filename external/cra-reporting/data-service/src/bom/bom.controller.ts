import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { InternalServiceGuard } from '../common/internal-service.guard';
import { readCompanyCode } from '../common/request-context';
import { CompleteExternalBomUploadDto } from './dto/complete-external-bom-upload.dto';
import { CreateBomDocumentDto } from './dto/create-bom-document.dto';
import { InitBomUploadDto } from './dto/init-bom-upload.dto';
import { LinkBomDocumentProductDto } from './dto/link-bom-document-product.dto';
import { ListBomLibraryDto } from './dto/list-bom-library.dto';
import { RegisterExternalBomUploadDto } from './dto/register-external-bom-upload.dto';
import { BomService } from './bom.service';

@Controller('internal/v1/bom-documents')
@UseGuards(InternalServiceGuard)
export class BomController {
  constructor(private readonly bomService: BomService) {}

  @Get()
  async list(
    @Req() request: Request,
    @Query('kind') kind?: string,
  ) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.bomService.listDocuments(companyCode, kind),
    };
  }

  @Get('library')
  async listLibrary(@Req() request: Request, @Query() query: ListBomLibraryDto) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.bomService.listLibrary(companyCode, query),
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Req() request: Request) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.bomService.findDocument(id, companyCode),
    };
  }

  @Get(':id/content')
  async getContent(@Param('id') id: string, @Req() request: Request) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.bomService.getDocumentContent(companyCode, id),
    };
  }

  @Post()
  async create(
    @Req() request: Request,
    @Body() payload: CreateBomDocumentDto,
  ) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.bomService.createDocument(companyCode, payload),
    };
  }

  @Post('init-upload')
  async initUpload(
    @Req() request: Request,
    @Body() payload: InitBomUploadDto,
  ) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.bomService.initUpload(companyCode, payload),
    };
  }

  @Post('register-external-upload')
  async registerExternalUpload(
    @Req() request: Request,
    @Body() payload: RegisterExternalBomUploadDto,
  ) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.bomService.registerExternalUpload(companyCode, payload),
    };
  }

  @Post(':id/complete-upload')
  async completeUpload(@Param('id') id: string, @Req() request: Request) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.bomService.completeUpload(companyCode, id),
    };
  }

  @Post(':id/complete-external-upload')
  async completeExternalUpload(
    @Param('id') id: string,
    @Req() request: Request,
    @Body() payload: CompleteExternalBomUploadDto,
  ) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.bomService.completeExternalUpload(
        companyCode,
        id,
        payload,
      ),
    };
  }

  @Get(':id/links')
  async listDocumentLinks(@Param('id') id: string, @Req() request: Request) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.bomService.listDocumentLinks(companyCode, id),
    };
  }

  @Post(':id/links')
  async linkDocumentToProduct(
    @Param('id') id: string,
    @Req() request: Request,
    @Body() payload: LinkBomDocumentProductDto,
  ) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.bomService.linkDocumentToProduct(companyCode, id, payload),
    };
  }

  @Post(':id/links/:productReleaseId/unlink')
  async unlinkDocumentFromProduct(
    @Param('id') id: string,
    @Param('productReleaseId') productReleaseId: string,
    @Req() request: Request,
  ) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.bomService.unlinkDocumentFromProduct(
        companyCode,
        id,
        productReleaseId,
      ),
    };
  }

  @Get(':id/impacted-products')
  async listImpactedProducts(@Param('id') id: string, @Req() request: Request) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.bomService.listImpactedProducts(companyCode, id),
    };
  }
}
