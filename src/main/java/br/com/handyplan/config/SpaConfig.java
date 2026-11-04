package br.com.handyplan.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

import java.io.IOException;

/**
 * Serve o front embutido (classpath:/static, gerado pelo profile "full") e faz o fallback de SPA:
 * um GET que não é arquivo estático nem /api/** devolve index.html, para o React Router funcionar ao recarregar.
 * Sem o front embutido (só backend), nada é servido e tudo segue como 404 JSON.
 */
@Configuration
@Order(Ordered.HIGHEST_PRECEDENCE) // registra "/**" antes do padrão do Spring Boot
public class SpaConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/**")
                .addResourceLocations("classpath:/static/")
                .resourceChain(false)
                .addResolver(new SpaResourceResolver());
    }

    static class SpaResourceResolver extends PathResourceResolver {
        @Override
        protected Resource getResource(String caminho, Resource local) throws IOException {
            Resource arquivo = super.getResource(caminho, local);
            if (arquivo != null) {
                return arquivo;
            }
            if (naoEhRotaDoFront(caminho)) {
                return null; // vira 404 (JSON, pelo ApiExceptionHandler)
            }
            Resource index = local.createRelative("index.html");
            return index.exists() && index.isReadable() ? index : null;
        }

        /** /api/** e pedidos de arquivo (último segmento com ponto) nunca caem no fallback. */
        private static boolean naoEhRotaDoFront(String caminho) {
            if (caminho.equals("api") || caminho.startsWith("api/")) {
                return true;
            }
            String ultimo = caminho.substring(caminho.lastIndexOf('/') + 1);
            return ultimo.contains(".");
        }
    }
}
