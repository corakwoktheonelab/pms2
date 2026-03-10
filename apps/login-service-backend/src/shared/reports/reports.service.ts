import { Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import * as path from 'path';
import * as fs from 'fs';
import jsreportClient = require('jsreport-client');

@Injectable()
export class ReportsService {
  private client: any;

  constructor() {
    // Your jsreport server
    this.client = jsreportClient('http://localhost:5488');
  }

  /** Load JSON from /dist/shared/reports/sample-data */
  private loadJson(filename: string): any {
    try {
      const filePath = path.join(__dirname, 'sample-data', filename);
      const text = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(text);
    } catch (err) {
      console.error(err);
      throw new InternalServerErrorException(`Cannot load JSON file: ${filename}`);
    }
  }

  /** Load HTML from /dist/shared/reports/templates */
  private loadTemplate(filename: string): string {
    const filePath = path.join(__dirname, 'templates', filename);
    return fs.readFileSync(filePath, 'utf8');
  }

  /** Build joined report object from JSON files */
  private async buildReportData(testSuiteId: string) {
    // Load all JSON files
    const suiteJson = this.loadJson('test.testSuite.json');
    const taskJson = this.loadJson('test.testTask.json');
    const itemJson = this.loadJson('test.testItem.json');
    const testingJson = this.loadJson('test.testingReport.json');

    /** ------------------------------
     * 1. Find TestSuite
     * ------------------------------ */
    const suite = suiteJson.TestSuites
      ? suiteJson.TestSuites.find(s => s.TestSuiteId === testSuiteId)
      : suiteJson.find(s => s.TestSuiteId === testSuiteId);

    if (!suite) throw new NotFoundException(`TestSuite ${testSuiteId} not found.`);

    /** ------------------------------
     * 2. Resolve TestTasks from OIDs
     * ------------------------------ */
    const taskIds = suite.TestTasks.map(t => t.$oid);

    const tasks = taskJson.TestTasks
      ? taskJson.TestTasks.filter(t => taskIds.includes(t._id.$oid))
      : taskJson.filter(t => taskIds.includes(t._id.$oid));

    /** ------------------------------
     * 3. Attach TestItem to each task
     * ------------------------------ */
    const items = itemJson.TestItems ?? itemJson;

    const tasksWithItems = tasks.map(task => {
      const item = items.find(i => i._id.$oid === task.TestItemMongoId);
      return { ...task, TestItem: item ?? null };
    });

    /** ------------------------------
     * 4. TestingReport belongs to TestSuite via SubProjectMongoId
     * ------------------------------ */
    const testingReports = (
      testingJson.TestingReports ?? testingJson
    ).filter(rep =>
      rep.subProjectMongoId?.$oid === suite.SubProjectMongoId?.$oid
    );

    /** ------------------------------
     * 5. Return merged object
     * ------------------------------ */
    return {
      suite,
      tasks: tasksWithItems,
      testingReport: testingReports,
    };
  }

  /** Render PDF via jsreport server */
  async generateTestSuitePdf(testSuiteId: string): Promise<Buffer> {
    try {
      const data = await this.buildReportData(testSuiteId);
      const html = this.loadTemplate('lims-test-report.template.html');

      const response = await this.client.render({
        template: {
          content: html,
          engine: 'handlebars',
          recipe: 'chrome-pdf',
        },
        data,
      });

      return await response.body();
    } catch (err) {
      console.error(err);
      throw new InternalServerErrorException('Failed to generate LIMS Report PDF');
    }
  }
}
