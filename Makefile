###############################
# Common defaults/definitions #
###############################

# Checks two given strings for equality.
eq = $(if $(or $(1),$(2)),$(and $(findstring $(1),$(2)),\
                                $(findstring $(2),$(1))),1)




###########
# Aliases #
###########

down: docker.down


up: docker.up


destroy: docker.destroy



###################
# Docker commands #
###################

# Stop Docker Compose environment and remove all related containers.
#
# Usage:
#	make docker.down

docker.down:
	docker compose down --remove-orphans


# Stop the stack and permanently remove its database volume.
docker.destroy:
	docker compose down --remove-orphans --volumes


# Run Docker Compose environment.
#
# Usage:
#	make docker.up [( [background=no]
#	                | background=yes [log=(no|yes)] )]

docker.up:
	docker compose up --build --scale app=2 \
		$(if $(call eq,$(background),yes),-d,)
ifeq ($(background),yes)
ifeq ($(log),yes)
	docker compose logs -f
endif
endif




##################
# .PHONY section #
##################

.PHONY: down up destroy \
        docker.down docker.destroy docker.up
