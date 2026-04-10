import { Controller, Get, Param, Res } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger';
import { ReportsService } from './reports.service';
import { Response } from 'express';

@ApiTags('Reports')
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('test-suite/:id')
  @ApiOperation({ summary: 'Generate test suite PDF report' })
  @ApiParam({ name: 'id', example: 'test-suite-001' })
  @ApiProduces('application/pdf')
  @ApiOkResponse({
    description: 'Binary PDF report stream returned',
    schema: {
      type: 'string',
      format: 'binary',
      example: '%PDF-1.7 binary stream',
    },
  })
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
