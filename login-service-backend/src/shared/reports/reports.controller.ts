import { Controller, Get, Param, Res } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiOkResponse,
  ApiParam,
  ApiNotFoundResponse,
  ApiProduces,
} from '@nestjs/swagger';
import { ReportsService } from './reports.service';
import { Response } from 'express';

@ApiTags('報表')
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('test-suite/:id')
  @ApiOperation({ summary: '產出測試套件報表', description: '依據測試套件 ID 產出 PDF 格式的報表，並直接回傳 PDF 檔案內容。' })
  @ApiParam({ name: 'id', description: '測試套件 ID', example: 'TS-001' })
  @ApiProduces('application/pdf')
  @ApiOkResponse({ description: '成功產出 PDF 報表', content: { 'application/pdf': {} } })
  @ApiNotFoundResponse({ description: '找不到指定的測試套件' })
  async generate(@Param('id') testSuiteId: string, @Res() res: Response) {
    const pdf = await this.reportsService.generateTestSuitePdf(testSuiteId);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${testSuiteId}.pdf"`,
      'Content-Length': pdf.length,
    });

    res.end(pdf);
  }
}
