import { type INestApplication, Injectable } from '@nestjs/common'
import {
  DocumentBuilder,
  SwaggerModule as NestSwaggerModule,
} from '@nestjs/swagger'

import { EnvService } from '@/modules/env/env.service'

@Injectable()
export class SwaggerService {
  constructor(private readonly env: EnvService) {}

  setup(app: INestApplication) {
    if (!this.env.get('SWAGGER_ENABLED')) {
      return
    }

    const path = this.env.get('SWAGGER_PATH')
    const appName = this.env.get('APP_NAME')
    const appDescription = this.env.get('APP_DESCRIPTION')
    const appVersion = this.env.get('APP_VERSION')
    const backofficeServerUrl = this.env.get('SWAGGER_SERVER_BACKOFFICE_URL')
    const backofficeServerDescription = this.env.get(
      'SWAGGER_SERVER_BACKOFFICE_DESCRIPTION',
    )
    const tenantDemoServerUrl = this.env.get('SWAGGER_SERVER_TENANT_DEMO_URL')
    const tenantDemoServerDescription = this.env.get(
      'SWAGGER_SERVER_TENANT_DEMO_DESCRIPTION',
    )
    const termsOfServiceUrl = this.env.get('SWAGGER_TERMS_OF_SERVICE_URL')
    const contactName = this.env.get('SWAGGER_CONTACT_NAME')
    const contactUrl = this.env.get('SWAGGER_CONTACT_URL')
    const contactEmail = this.env.get('SWAGGER_CONTACT_EMAIL')
    const licenseName = this.env.get('SWAGGER_LICENSE_NAME')
    const licenseUrl = this.env.get('SWAGGER_LICENSE_URL')
    const externalDocsDescription = this.env.get(
      'SWAGGER_EXTERNAL_DOCS_DESCRIPTION',
    )
    const externalDocsUrl = this.env.get('SWAGGER_EXTERNAL_DOCS_URL')

    const config = new DocumentBuilder()
      .setTitle(appName)
      .setDescription(appDescription)
      .setVersion(appVersion)
      .setTermsOfService(termsOfServiceUrl)
      .setContact(contactName, contactUrl, contactEmail)
      .setLicense(licenseName, licenseUrl)
      .addServer(backofficeServerUrl, backofficeServerDescription)
      .addServer(tenantDemoServerUrl, tenantDemoServerDescription)
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Informe o access token JWT no formato: Bearer <token>',
        },
        'BearerAuth',
      )
      .addSecurityRequirements('BearerAuth')
      .setExternalDoc(externalDocsDescription, externalDocsUrl)
      .build()

    const documentFactory = () => NestSwaggerModule.createDocument(app, config)

    NestSwaggerModule.setup(path, app, documentFactory, {
      jsonDocumentUrl: `${path}/json`,
      yamlDocumentUrl: `${path}/yaml`,
      customSiteTitle: `${appName} - API Docs`,
      swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
        docExpansion: 'list',
        filter: true,
        showExtensions: true,
        showCommonExtensions: true,
      },
    })
  }
}
