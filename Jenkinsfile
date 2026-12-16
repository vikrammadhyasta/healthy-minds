pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
    }

    environment {
        COMPOSE_FILE = 'docker-compose.prod.yml'
        PROJECT_NAME = 'healthy_minds_prod'
    }

    stages {
        stage('Secret & Repo Hygiene Check') {
            steps {
                sh '''
                    set -e
                    if git ls-files | grep -E '(^|/)(\\.env|backend/\\.env|venv/|\\.venv/)$'; then
                        echo "ERROR: Sensitive or local environment files tracked in git!"
                        exit 1
                    fi
                '''
            }
        }

        stage('Frontend Tests & Build') {
            steps {
                sh '''
                    set -e
                    pnpm install --frozen-lockfile
                    pnpm test
                    pnpm build
                '''
            }
        }

        stage('Backend Tests') {
            steps {
                sh '''
                    set -e
                    docker compose -f ${COMPOSE_FILE} -p ${PROJECT_NAME} run --rm --no-deps \
                      -e ENVIRONMENT=development \
                      -e DATABASE_URL=sqlite:///tmp/test_hm.db \
                      api pytest -v
                '''
            }
        }

        stage('Build Production Containers') {
            steps {
                sh '''
                    set -e
                    docker compose -f ${COMPOSE_FILE} -p ${PROJECT_NAME} build --pull
                '''
            }
        }

        stage('Deploy & Health Verification') {
            steps {
                sh '''
                    set -e
                    docker compose -f ${COMPOSE_FILE} -p ${PROJECT_NAME} up -d
                    docker compose -f ${COMPOSE_FILE} -p ${PROJECT_NAME} exec -T proxy \
                      wget -qO- http://127.0.0.1/health
                '''
            }
        }
    }

    post {
        failure {
            echo "Pipeline failed. Inspect stage logs and container status before retrying."
        }
        always {
            cleanWs(deleteDirs: true, disableDeferredWipeout: true)
        }
    }
}
