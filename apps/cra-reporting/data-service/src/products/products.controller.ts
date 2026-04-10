import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Post,
  Req,
  Body,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { InternalServiceGuard } from '../common/internal-service.guard';
import { readCompanyCode } from '../common/request-context';
import { CreateProductReleaseDto } from './dto/create-product-release.dto';
import { ProductsService } from './products.service';

@Controller('internal/v1/product-releases')
@UseGuards(InternalServiceGuard)
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  async list(@Req() request: Request) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.productsService.list(companyCode),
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
      data: await this.productsService.findOne(id, companyCode),
    };
  }

  @Post()
  async create(@Body() payload: CreateProductReleaseDto, @Req() request: Request) {
    const companyCode = readCompanyCode(request);
    if (!companyCode) {
      throw new BadRequestException('x-company-code header is required');
    }

    return {
      success: true,
      data: await this.productsService.create(companyCode, payload),
    };
  }
}
