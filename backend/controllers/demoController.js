import { getDemoWorkspacePayload } from '../services/demoWorkspaceService.js';
import { evaluateDiseaseRisk } from '../services/riskEngineService.js';
import { sendSuccess } from '../utilities/apiResponse.js';

export function getDemoWorkspace(req, res) {
  const payload = getDemoWorkspacePayload();
  const demoRiskTomato = evaluateDiseaseRisk({
    crop: 'tomato',
    floweringStage: 'full_bloom',
    weatherData: payload.demoWeatherScenario,
    recentScanStatus: 'healthy_looking',
  });
  const demoRiskStrawberry = evaluateDiseaseRisk({
    crop: 'strawberry',
    floweringStage: 'petal_fall',
    weatherData: payload.demoWeatherScenario,
    recentScanStatus: 'suspected_issue',
  });

  return sendSuccess(res, {
    code: 'DEMO_WORKSPACE',
    message: 'Isolated demonstration workspace data loaded.',
    data: {
      ...payload,
      demoRiskAssessments: {
        tomato: demoRiskTomato,
        strawberry: demoRiskStrawberry,
      },
    },
  });
}
